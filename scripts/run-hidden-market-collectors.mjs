/**
 * CLI Runner: Hidden Job Market Signal Collectors
 * Executed daily via GitHub Actions or manual workflow_dispatch.
 *
 * Responsibilities:
 *  1. Authenticates via SUPABASE_SERVICE_ROLE_KEY (server-side only, no VITE_ prefix).
 *  2. Enforces explicit user_id scoping on every database operation.
 *  3. Queries today's job_runs to calculate cumulative daily AI usage.
 *  4. Enforces per-run (100) and per-day (300) AI call caps.
 *  5. Runs collectors per target company with error isolation and domain rate limits.
 *  6. Upserts signals with dedupe_key (zero duplicate insertions).
 *  7. Logs comprehensive execution statistics to job_runs table.
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 2)
 */

import { createClient } from '@supabase/supabase-js'
import { checkCronAiBudget } from '../src/lib/ai/budgetGuard.js'
import * as careersDiff from '../src/services/hiddenMarket/collectors/careersDiff.js'
import * as githubSignals from '../src/services/hiddenMarket/collectors/githubSignals.js'
import * as hnHiring from '../src/services/hiddenMarket/collectors/hnHiring.js'
import * as newsRss from '../src/services/hiddenMarket/collectors/newsRss.js'
import * as fundingBridge from '../src/services/hiddenMarket/collectors/fundingBridge.js'
import * as atsSources from '../src/services/hiddenMarket/collectors/atsSources.js'
import { pruneOldSnapshots } from '../src/services/hiddenMarket/snapshotRetention.js'
import { shouldRunSource, recordSourceRuns } from '../src/services/hiddenMarket/collectors/cadence.js'
import { computeHiringScore } from '../src/services/hiddenMarket/scoring/hiringScore.js'
import { evaluateAlert } from '../src/services/hiddenMarket/scoring/alertRules.js'
import { MODEL_VERSION } from '../src/services/hiddenMarket/scoring/weights.js'
import {
  buildSignalRow,
  buildScoreHistoryRow,
  latestHistoryScore,
  dedupeKeysOf,
} from '../src/services/hiddenMarket/scoring/runHelpers.js'

// 1. Environment & Secrets Check
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('[Runner Error] SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required to run signal collectors.')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const GITHUB_TOKEN = process.env.GITHUB_TOKEN || ''
const MAX_COMPANIES_PER_RUN = parseInt(process.env.MAX_COMPANIES_PER_RUN || '50', 10)

async function getTodayAiUsage() {
  const today = new Date().toISOString().split('T')[0]
  try {
    const { data, error } = await supabase
      .from('job_runs')
      .select('stats')
      .eq('job_name', 'hidden_market_collectors')
      .gte('started_at', `${today}T00:00:00.000Z`)

    if (error || !data) return 0

    let total = 0
    for (const row of data) {
      if (row.stats && typeof row.stats.ai_calls_used === 'number') {
        total += row.stats.ai_calls_used
      }
    }
    return total
  } catch {
    return 0
  }
}

/**
 * Compute and persist a company's hiring-likelihood score and dispatch alerts.
 * Every read/write is explicitly user_id scoped. Never throws for a missing
 * optional table (alerts/settings) so scoring is never blocked.
 * @param {Object} company
 * @returns {Promise<{ score: number, reasons: Array, alertCreated: boolean, historyWritten: boolean }|null>}
 */
async function computeAndStoreScore(company) {
  // 1. Previous score derived from score history (spec Phase 3), falling back
  //    to the current score row when no history exists yet.
  let previousScore = null
  try {
    const { data: historyRows } = await supabase
      .from('hiring_score_history')
      .select('score, computed_at')
      .eq('company_id', company.id)
      .eq('user_id', company.user_id)
      .order('computed_at', { ascending: false })
      .limit(50)
    previousScore = latestHistoryScore(historyRows)
  } catch {
    // History table may not exist yet; fall through to the score row.
  }

  if (previousScore === null) {
    const { data: prevRow } = await supabase
      .from('hiring_scores')
      .select('score')
      .eq('company_id', company.id)
      .eq('user_id', company.user_id)
      .maybeSingle()
    previousScore = prevRow?.score ?? null
  }

  // 2. All persisted signals for this company (user scoped) - decay needs history
  const { data: signals, error: sigErr } = await supabase
    .from('company_signals')
    .select('type, strength, summary, detected_at, evidence_url, source_type')
    .eq('company_id', company.id)
    .eq('user_id', company.user_id)

  if (sigErr) throw new Error(sigErr.message)

  const { score, reasons } = computeHiringScore(signals || [])
  const computedAt = new Date()
  const computedIso = computedAt.toISOString()

  // 3. Upsert the score (company_id is the primary key)
  const { error: upsertErr } = await supabase
    .from('hiring_scores')
    .upsert(
      {
        company_id: company.id,
        user_id: company.user_id,
        score,
        reasons,
        model_version: MODEL_VERSION,
        computed_at: computedIso,
      },
      { onConflict: 'company_id' }
    )

  if (upsertErr) throw new Error(upsertErr.message)

  // 3b. Append an immutable score-history snapshot (spec 4.3 E). Never fatal:
  //     scoring must keep working if the history table is unavailable.
  let historyWritten = false
  let historyId = null
  try {
    const { data: historyRow, error: historyErr } = await supabase
      .from('hiring_score_history')
      .insert(buildScoreHistoryRow(company, { score, reasons }, computedAt))
      .select('id')
      .maybeSingle()
    historyWritten = !historyErr
    historyId = historyRow?.id ?? null
    if (historyErr) console.error(`  - Score history insert failed for ${company.name}:`, historyErr.message)
  } catch (historyErr) {
    console.error(`  - Score history insert failed for ${company.name}:`, historyErr.message)
  }

  // 4. Alert decision, honoring the user's opt-out setting
  let alertsEnabled = true
  try {
    const { data: settings } = await supabase
      .from('hidden_market_settings')
      .select('alerts_enabled')
      .eq('user_id', company.user_id)
      .maybeSingle()
    if (settings && settings.alerts_enabled === false) alertsEnabled = false
  } catch {
    // Settings table may not exist yet; default to enabled
  }

  let alertCreated = false
  if (alertsEnabled) {
    let lastAlert = null
    try {
      const { data } = await supabase
        .from('hiring_alerts')
        .select('score, created_at')
        .eq('company_id', company.id)
        .eq('user_id', company.user_id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      lastAlert = data
    } catch {
      // Alerts table may not exist yet
    }

    const decision = evaluateAlert({
      companyId: company.id,
      previousScore,
      newScore: score,
      lastAlertScore: lastAlert?.score ?? null,
      lastAlertAt: lastAlert?.created_at ?? null,
    })

    if (decision.alert) {
      const { data: alertRows, error: alertErr } = await supabase
        .from('hiring_alerts')
        .upsert(
          {
            user_id: company.user_id,
            company_id: company.id,
            alert_type: decision.reason,
            score,
            previous_score: previousScore,
            reasons,
            dedupe_key: decision.dedupeKey,
            // In-app alerts are surfaced immediately; email digest delivery
            // state (pending/failed/skipped) lands here in a later phase.
            delivery_status: 'delivered',
            // Provenance: link the alert to the score snapshot that produced it.
            // related_signal_id stays NULL for score-based alerts.
            score_history_id: historyId,
          },
          { onConflict: 'user_id,dedupe_key', ignoreDuplicates: true }
        )
        .select('id')

      if (alertErr) {
        console.error(`  - Alert insert failed for ${company.name}:`, alertErr.message)
      } else if (alertRows && alertRows.length > 0) {
        alertCreated = true
      }
    }
  }

  return { score, reasons, alertCreated, historyWritten }
}

export async function runCollectors() {
  const startTime = new Date()
  console.log(`[Signal Runner] Starting collection run at ${startTime.toISOString()}...`)

  // 1. Initialize job run record in database
  const { data: jobRunRecord } = await supabase
    .from('job_runs')
    .insert({
      job_name: 'hidden_market_collectors',
      started_at: startTime.toISOString(),
      status: 'running',
      stats: { started_at: startTime.toISOString() },
    })
    .select('id')
    .single()

  const runId = jobRunRecord?.id

  const stats = {
    companies_scanned: 0,
    signals_created: 0,
    snapshots_updated: 0,
    ats_boards_detected: 0,
    ats_roles_found: 0,
    ats_baselines_created: 0,
    scores_computed: 0,
    history_rows: 0,
    alerts_created: 0,
    ai_calls_used: 0,
    skipped_ai: false,
    skip_ai_reason: null,
    sources_skipped: 0,
    source_last_run: {},
    retries: 0,
    errors: [],
  }

  try {
    // 2. Read today's cumulative AI usage
    const dailyUsage = await getTodayAiUsage()
    console.log(`[Signal Runner] Cumulative AI usage today so far: ${dailyUsage} calls`)

    // Check initial cron budget
    const budgetCheck = checkCronAiBudget({ runUsage: 0, dailyUsage })
    if (!budgetCheck.allowed) {
      stats.skipped_ai = true
      stats.skip_ai_reason = budgetCheck.reason
      console.warn(`[Signal Runner] ${budgetCheck.reason}. AI role extraction will be skipped.`)
    }

    // 3. Fetch active target companies (up to per-run limit, prioritized)
    const { data: targetCompanies, error: fetchErr } = await supabase
      .from('target_companies')
      .select('id, user_id, name, domain, careers_url, github_org, priority')
      .order('priority', { ascending: true })
      .order('updated_at', { ascending: true })
      .limit(MAX_COMPANIES_PER_RUN)

    if (fetchErr) {
      throw new Error(`Failed to fetch target companies: ${fetchErr.message}`)
    }

    console.log(`[Signal Runner] Found ${targetCompanies.length} companies to scan (limit: ${MAX_COMPANIES_PER_RUN})`)

    // 3b. Per-source cadence: read the previous run's source timestamps so slow
    //     sources (GitHub, Hacker News) are polled weekly, not every run.
    let previousSourceRuns = {}
    try {
      const { data: lastRuns } = await supabase
        .from('job_runs')
        .select('stats')
        .eq('job_name', 'hidden_market_collectors')
        .order('started_at', { ascending: false })
        .limit(1)
      if (lastRuns?.[0]?.stats?.source_last_run) {
        previousSourceRuns = lastRuns[0].stats.source_last_run
      }
    } catch {
      // No prior run / stats unavailable => treat every source as due.
    }

    const isDue = (source) => shouldRunSource(source, previousSourceRuns[source], startTime)
    const executedSources = new Set()
    const dueSources = {
      careers: isDue('careers'),
      ats: isDue('ats'),
      github: isDue('github'),
      hn: isDue('hn'),
      news: isDue('news'),
      funding: isDue('funding'),
    }
    const skippedSources = new Set(
      Object.entries(dueSources).filter(([, due]) => !due).map(([source]) => source)
    )
    if (skippedSources.size > 0) {
      console.log(`[Signal Runner] Cadence skip (not due this run): ${Array.from(skippedSources).join(', ')}`)
    }

    // 4. Process each company with isolated error handling
    for (const company of targetCompanies) {
      stats.companies_scanned++
      console.log(`\n[Scan ${stats.companies_scanned}/${targetCompanies.length}] Processing "${company.name}" (User: ${company.user_id.slice(0, 8)}...)...`)

      try {
        const companySignals = []

        // Dynamic budget check before each company
        const currentBudget = checkCronAiBudget({
          runUsage: stats.ai_calls_used,
          dailyUsage,
        })
        const shouldSkipAi = stats.skipped_ai || !currentBudget.allowed

        if (!shouldSkipAi && !currentBudget.allowed) {
          stats.skipped_ai = true
          stats.skip_ai_reason = currentBudget.reason
        }

        // A. Careers Diff Collector
        if (company.careers_url && dueSources.careers) {
          executedSources.add('careers')
          try {
            // Fetch latest snapshot for this company (explicitly user_id scoped)
            const { data: lastSnapshot } = await supabase
              .from('careers_snapshots')
              .select('content_hash, cleaned_text')
              .eq('company_id', company.id)
              .eq('user_id', company.user_id)
              .order('captured_at', { ascending: false })
              .limit(1)
              .maybeSingle()

            const diffResult = await careersDiff.collect(company, {
              lastSnapshot,
              skipAi: shouldSkipAi,
              rateLimitMs: 2000,
            })

            if (diffResult.newSnapshot) {
              // Store new snapshot (user_id scoped)
              await supabase
                .from('careers_snapshots')
                .insert({
                  company_id: company.id,
                  user_id: company.user_id,
                  careers_url: company.careers_url,
                  content_hash: diffResult.newSnapshot.content_hash,
                  cleaned_text: diffResult.newSnapshot.cleaned_text,
                  byte_size: diffResult.newSnapshot.byte_size,
                })
              stats.snapshots_updated++

              // Enforce retention: keep only the latest 5 snapshots per company
              try {
                await pruneOldSnapshots(supabase, company.id, company.user_id, 5)
              } catch (err) {
                // Retention should never prevent other collectors from running.
                console.error(`  - Snapshot retention failed for ${company.name}:`, err.message)
                stats.errors.push({ company: company.name, collector: 'snapshotRetention', error: err.message })
              }
            }

            if (!shouldSkipAi && diffResult.signals?.length > 0) {
              stats.ai_calls_used++
            }

            companySignals.push(...(diffResult.signals || []))
          } catch (err) {
            console.error(`  - CareersDiff failed for ${company.name}:`, err.message)
            stats.errors.push({ company: company.name, collector: 'careersDiff', error: err.message })
          }
        }

        // B. ATS Sources Collector (Greenhouse / Lever / Ashby public JSON boards)
        if (company.careers_url && dueSources.ats) {
          executedSources.add('ats')
          try {
            const atsDetected = atsSources.detectAts(company.careers_url)
            if (atsDetected) {
              stats.ats_boards_detected++

              // Prior cumulative role snapshot (user scoped). Missing => baseline.
              let priorSeenRoleIds
              try {
                const { data: atsSnap } = await supabase
                  .from('ats_role_snapshots')
                  .select('seen_role_ids')
                  .eq('company_id', company.id)
                  .eq('user_id', company.user_id)
                  .maybeSingle()
                priorSeenRoleIds = atsSnap ? atsSnap.seen_role_ids : undefined
              } catch (snapErr) {
                // Snapshot table unavailable => treat as baseline (never spam alerts).
                console.error(`  - ATS snapshot read failed for ${company.name}:`, snapErr.message)
                priorSeenRoleIds = undefined
              }

              const atsResult = await atsSources.collect(company, {
                rateLimitMs: 2000,
                seenRoleIds: priorSeenRoleIds,
              })

              if (atsResult.isBaseline) {
                stats.ats_baselines_created++
                console.log(`  - ATS baseline captured for ${company.name} (${atsResult.totalRoles} roles, no alerts on first scan)`)
              } else {
                stats.ats_roles_found += atsResult.signals.length
                companySignals.push(...atsResult.signals)
              }

              // Persist the cumulative role snapshot (user scoped).
              try {
                await supabase
                  .from('ats_role_snapshots')
                  .upsert(
                    {
                      company_id: company.id,
                      user_id: company.user_id,
                      provider: atsResult.provider,
                      seen_role_ids: atsResult.seenRoleIds,
                      updated_at: new Date().toISOString(),
                    },
                    { onConflict: 'company_id' }
                  )
              } catch (upsertErr) {
                console.error(`  - ATS snapshot upsert failed for ${company.name}:`, upsertErr.message)
                stats.errors.push({ company: company.name, collector: 'atsSnapshot', error: upsertErr.message })
              }
            }
          } catch (err) {
            console.error(`  - AtsSources failed for ${company.name}:`, err.message)
            stats.errors.push({ company: company.name, collector: 'atsSources', error: err.message })
          }
        }

        // C. GitHub Signals Collector (weekly cadence)
        if (company.github_org && dueSources.github) {
          executedSources.add('github')
          try {
            const ghSignals = await githubSignals.collect(company, {
              githubToken: GITHUB_TOKEN,
              rateLimitMs: 1500,
            })
            companySignals.push(...ghSignals)
          } catch (err) {
            console.error(`  - GitHubSignals failed for ${company.name}:`, err.message)
            stats.errors.push({ company: company.name, collector: 'githubSignals', error: err.message })
          }
        }

        // D. Hacker News Hiring Collector (weekly cadence)
        if (dueSources.hn) {
          executedSources.add('hn')
          try {
            const hnSignals = await hnHiring.collect(company, { rateLimitMs: 1500 })
            companySignals.push(...hnSignals)
          } catch (err) {
            console.error(`  - HnHiring failed for ${company.name}:`, err.message)
            stats.errors.push({ company: company.name, collector: 'hnHiring', error: err.message })
          }
        }

        // E. Google News RSS Collector (daily cadence)
        if (dueSources.news) {
          executedSources.add('news')
          try {
            const newsSignals = await newsRss.collect(company, { rateLimitMs: 2000 })
            companySignals.push(...newsSignals)
          } catch (err) {
            console.error(`  - NewsRss failed for ${company.name}:`, err.message)
            stats.errors.push({ company: company.name, collector: 'newsRss', error: err.message })
          }
        }

        // F. Funding Bridge Collector (scoped to company, daily cadence)
        if (dueSources.funding) {
          executedSources.add('funding')
          try {
            const fundSignals = await fundingBridge.collect(company, { supabase })
            companySignals.push(...fundSignals)
          } catch (err) {
            console.error(`  - FundingBridge failed for ${company.name}:`, err.message)
            stats.errors.push({ company: company.name, collector: 'fundingBridge', error: err.message })
          }
        }

        // 5. Persist collected signals (user_id scoped, deduplication guaranteed)
        if (companySignals.length > 0) {
          const nowIso = new Date().toISOString()
          const rowsToInsert = companySignals.map(sig =>
            buildSignalRow(company, sig, nowIso)
          )

          const { data: inserted, error: insertErr } = await supabase
            .from('company_signals')
            .upsert(rowsToInsert, {
              onConflict: 'company_id,dedupe_key',
              ignoreDuplicates: true,
            })
            .select('id')

          if (insertErr) {
            console.error(`  - Signal insert failed for ${company.name}:`, insertErr.message)
            stats.errors.push({ company: company.name, collector: 'signals', error: insertErr.message })
          } else {
            stats.signals_created += inserted?.length || 0
            console.log(`  ✓ Inserted ${inserted?.length || 0} new signals for ${company.name}`)
          }

          // Touch last_seen_at for every dedupe key observed this run so the
          // provenance column reflects re-observation, not just first insert.
          const keys = dedupeKeysOf(rowsToInsert)
          if (keys.length > 0) {
            try {
              await supabase
                .from('company_signals')
                .update({ last_seen_at: nowIso })
                .eq('company_id', company.id)
                .eq('user_id', company.user_id)
                .in('dedupe_key', keys)
            } catch (touchErr) {
              console.error(`  - last_seen_at touch failed for ${company.name}:`, touchErr.message)
            }
          }
        } else {
          console.log(`  - 0 new signals for ${company.name}`)
        }

        // 6. Score the company (user_id scoped) and dispatch alerts.
        try {
          const scoreResult = await computeAndStoreScore(company)
          if (scoreResult) {
            stats.scores_computed++
            if (scoreResult.historyWritten) stats.history_rows++
            if (scoreResult.alertCreated) stats.alerts_created++
            console.log(`  ★ Hiring score for ${company.name}: ${scoreResult.score}/100${scoreResult.alertCreated ? ' (alert sent)' : ''}`)
          }
        } catch (scoreErr) {
          console.error(`  - Scoring failed for ${company.name}:`, scoreErr.message)
          stats.errors.push({ company: company.name, collector: 'scoring', error: scoreErr.message })
        }
      } catch (compErr) {
        // Isolated company failure
        console.error(`[Company Error] Unexpected failure on company "${company.name}":`, compErr.message)
        stats.errors.push({ company: company.name, error: compErr.message })
      }
    }

    // 6. Complete job run log
    const endTime = new Date()
    stats.duration_ms = endTime - startTime
    stats.sources_skipped = skippedSources.size
    stats.source_last_run = recordSourceRuns(previousSourceRuns, Array.from(executedSources), endTime)
    const finalStatus = stats.errors.length === 0 ? 'success' : (stats.signals_created > 0 ? 'partial_failure' : 'failed')

    console.log(`\n===============================================================`)
    console.log(`[Signal Runner Completed] Status: ${finalStatus}`)
    console.log(`  • Companies Scanned: ${stats.companies_scanned}`)
    console.log(`  • Signals Created:   ${stats.signals_created}`)
    console.log(`  • Snapshots Updated: ${stats.snapshots_updated}`)
    console.log(`  • ATS Boards Found:  ${stats.ats_boards_detected} (${stats.ats_roles_found} new roles, ${stats.ats_baselines_created} baselines)`)
    console.log(`  • Scores Computed:   ${stats.scores_computed}`)
    console.log(`  • History Snapshots: ${stats.history_rows}`)
    console.log(`  • Sources Skipped:   ${stats.sources_skipped} (cadence)`)
    console.log(`  • Alerts Created:    ${stats.alerts_created}`)
    console.log(`  • AI Calls Used:     ${stats.ai_calls_used}`)
    console.log(`  • Errors:            ${stats.errors.length}`)
    console.log(`  • Duration:          ${(stats.duration_ms / 1000).toFixed(2)}s`)
    console.log(`===============================================================\n`)

    if (runId) {
      await supabase
        .from('job_runs')
        .update({
          finished_at: endTime.toISOString(),
          status: finalStatus,
          error: stats.errors.length > 0 ? `${stats.errors.length} collector errors logged` : null,
          processed_count: stats.companies_scanned,
          retry_count: stats.retries,
          stats,
        })
        .eq('id', runId)
    }

    return stats
  } catch (fatalErr) {
    console.error(`[Signal Runner Fatal]`, fatalErr)
    if (runId) {
      await supabase
        .from('job_runs')
        .update({
          finished_at: new Date().toISOString(),
          status: 'failed',
          error: fatalErr.message,
          stats,
        })
        .eq('id', runId)
    }
    throw fatalErr
  }
}

// Execute if run directly from CLI
if (process.argv[1]?.includes('run-hidden-market-collectors.mjs')) {
  runCollectors()
    .then(() => process.exit(0))
    .catch(() => process.exit(1))
}
