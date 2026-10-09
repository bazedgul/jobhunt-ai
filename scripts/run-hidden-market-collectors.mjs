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
    ai_calls_used: 0,
    skipped_ai: false,
    skip_ai_reason: null,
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
        if (company.careers_url) {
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
        if (company.careers_url) {
          try {
            const atsDetected = atsSources.detectAts(company.careers_url)
            if (atsDetected) {
              stats.ats_boards_detected++
              const atsSignals = await atsSources.collect(company, { rateLimitMs: 2000 })
              stats.ats_roles_found += atsSignals.length
              companySignals.push(...atsSignals)
            }
          } catch (err) {
            console.error(`  - AtsSources failed for ${company.name}:`, err.message)
            stats.errors.push({ company: company.name, collector: 'atsSources', error: err.message })
          }
        }

        // C. GitHub Signals Collector
        if (company.github_org) {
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

        // D. Hacker News Hiring Collector
        try {
          const hnSignals = await hnHiring.collect(company, { rateLimitMs: 1500 })
          companySignals.push(...hnSignals)
        } catch (err) {
          console.error(`  - HnHiring failed for ${company.name}:`, err.message)
          stats.errors.push({ company: company.name, collector: 'hnHiring', error: err.message })
        }

        // E. Google News RSS Collector
        try {
          const newsSignals = await newsRss.collect(company, { rateLimitMs: 2000 })
          companySignals.push(...newsSignals)
        } catch (err) {
          console.error(`  - NewsRss failed for ${company.name}:`, err.message)
          stats.errors.push({ company: company.name, collector: 'newsRss', error: err.message })
        }

        // F. Funding Bridge Collector (scoped to company)
        try {
          const fundSignals = await fundingBridge.collect(company, { supabase })
          companySignals.push(...fundSignals)
        } catch (err) {
          console.error(`  - FundingBridge failed for ${company.name}:`, err.message)
          stats.errors.push({ company: company.name, collector: 'fundingBridge', error: err.message })
        }

        // 5. Persist collected signals (user_id scoped, deduplication guaranteed)
        if (companySignals.length > 0) {
          const rowsToInsert = companySignals.map(sig => ({
            company_id: company.id,
            user_id: company.user_id, // Explicit user scoping
            type: sig.type,
            strength: sig.strength,
            summary: sig.summary,
            evidence_url: sig.evidence_url,
            dedupe_key: sig.dedupe_key,
            detected_at: sig.detected_at,
          }))

          const { data: inserted, error: insertErr } = await supabase
            .from('company_signals')
            .upsert(rowsToInsert, {
              onConflict: 'company_id,dedupe_key',
              ignoreDuplicates: true,
            })
            .select('id')

          if (!insertErr && inserted) {
            stats.signals_created += inserted.length
            console.log(`  ✓ Inserted ${inserted.length} new signals for ${company.name}`)
          }
        } else {
          console.log(`  - 0 new signals for ${company.name}`)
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
    const finalStatus = stats.errors.length === 0 ? 'success' : (stats.signals_created > 0 ? 'partial_failure' : 'failed')

    console.log(`\n===============================================================`)
    console.log(`[Signal Runner Completed] Status: ${finalStatus}`)
    console.log(`  • Companies Scanned: ${stats.companies_scanned}`)
    console.log(`  • Signals Created:   ${stats.signals_created}`)
    console.log(`  • Snapshots Updated: ${stats.snapshots_updated}`)
    console.log(`  • ATS Boards Found:  ${stats.ats_boards_detected} (${stats.ats_roles_found} roles)`)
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
