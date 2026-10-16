/**
 * Hidden Job Market - Network Tab (Phase 4)
 * LinkedIn Connections.csv import (browser-side), warm-intro ranking, and
 * honest intro drafting. No LinkedIn login, no auto-send, no scraping.
 *
 * Spec Reference: docs/01-hidden-job-market-engine.md (Phase 4)
 */

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useUserProfile } from '../../context/UserProfileContext'
import { parseConnectionsCsv } from '../../services/hiddenMarket/network/parseConnectionsCsv.js'
import {
  rankIntroCandidates,
  computeIntroRank,
  buildUserContext,
  RELATION_LABELS,
} from '../../services/hiddenMarket/network/introRanker.js'
import { draftIntro, getVariant } from '../../services/hiddenMarket/network/introDrafter.js'
import { getNetworkTierConfig } from '../../services/hiddenMarket/network/tierConfig.js'
import {
  getConnections,
  importConnections,
  getWarmIntros,
  saveWarmIntros,
  updateIntroStatus,
  confirmIntroMatch,
  deleteAllNetworkData,
} from '../../services/hiddenMarket/network/networkService.js'

const STATUS_OPTIONS = ['suggested', 'drafted', 'sent', 'replied', 'dismissed']

const RELATION_CLS = {
  verified_current_employee: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  possible_current_employee: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  ex_colleague: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  same_university: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  same_city: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  second_degree: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
}

export default function NetworkTab({ user, companies = [], currentPlan = 'free' }) {
  const { profile } = useUserProfile()
  const tier = useMemo(() => getNetworkTierConfig(currentPlan), [currentPlan])

  const [connectionCount, setConnectionCount] = useState(0)
  const [intros, setIntros] = useState([])
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState(false)
  const [preview, setPreview] = useState(null)
  const [pendingRows, setPendingRows] = useState([])
  const [deleteOpen, setDeleteOpen] = useState(false)

  const [draftIntro, setDraftIntro] = useState(null)
  const [draftVariant, setDraftVariant] = useState(getVariant().id)
  const [draftText, setDraftText] = useState('')
  const [draftWarnings, setDraftWarnings] = useState([])
  const [generating, setGenerating] = useState(false)

  const fileInputRef = useRef(null)

  const companiesById = useMemo(() => {
    const map = {}
    for (const c of companies) map[c.id] = c
    return map
  }, [companies])

  const userContext = useMemo(
    () => buildUserContext({ ...(profile || {}), user_id: user?.id }),
    [profile, user?.id]
  )

  const loadNetwork = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    const [{ data: conns }, { data: introRows }] = await Promise.all([
      getConnections(user.id),
      getWarmIntros(user.id),
    ])
    for (const company of companies) {
      const candidates = rankIntroCandidates(company, conns || [], userContext)
      if (candidates.length) await saveWarmIntros(user.id, company.id, candidates)
    }
    setConnectionCount((conns || []).length)
    const { data: refreshedIntros } = await getWarmIntros(user.id)
    setIntros(refreshedIntros || introRows || [])
    setLoading(false)
  }, [user?.id, companies, userContext])

  useEffect(() => {
    loadNetwork()
  }, [loadNetwork])

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const parsed = parseConnectionsCsv(text)
      if (!parsed.length) {
        toast.error('No connections found. Export "Connections.csv" from LinkedIn and try again.')
        return
      }
      setPendingRows(parsed)
      setPreview({ rows: parsed.length, sample: parsed.slice(0, 5) })
    } catch {
      toast.error('Could not read that file')
    }
  }

  const runImport = async () => {
    if (!pendingRows.length) return
    setImporting(true)
    try {
      const res = await importConnections(user.id, pendingRows)
      if (res.error) {
        toast.error(res.error.message)
        setImporting(false)
        return
      }

      const { data: conns } = await getConnections(user.id)

      let matchedCompanies = 0
      let introCount = 0
      for (const company of companies) {
        const candidates = rankIntroCandidates(company, conns || [], userContext)
        if (candidates.length) {
          matchedCompanies++
          introCount += candidates.length
          await saveWarmIntros(user.id, company.id, candidates)
        }
      }

      toast.success(
        `Imported ${res.inserted} connections (${res.skipped} duplicates skipped). Matched ${introCount} warm intros across ${matchedCompanies} companies.`
      )
      setPreview(null)
      setPendingRows([])
      await loadNetwork()
    } catch (err) {
      toast.error(err.message || 'Import failed')
    } finally {
      setImporting(false)
    }
  }

  const handleDeleteAll = async () => {
    const { success, error } = await deleteAllNetworkData(user.id)
    if (!success) {
      toast.error(error?.message || 'Failed to delete network data')
      return
    }
    toast.success('Your network data has been deleted')
    setDeleteOpen(false)
    setIntros([])
    setConnectionCount(0)
  }

  const openDraft = (intro) => {
    setDraftIntro(intro)
    setDraftVariant(getVariant().id)
    setDraftText(intro.draft_message || '')
    setDraftWarnings([])
  }

  const generateDraft = async () => {
    if (!draftIntro) return
    setGenerating(true)
    try {
      const company = companiesById[draftIntro.company_id]
      const res = await draftIntro({
        connection: draftIntro.connection || {},
        company: { name: company?.name || draftIntro.connection?.company_raw || '' },
        relationType: draftIntro.relation_type,
        userContext,
        variant: draftVariant,
      })
      setDraftText(res.draft)
      setDraftWarnings(res.warnings || [])
      await updateIntroStatus(user.id, draftIntro.id, { status: 'drafted', draft_message: res.draft })
      setIntros(prev => prev.map(i => (i.id === draftIntro.id ? { ...i, status: 'drafted', draft_message: res.draft } : i)))
    } catch (err) {
      toast.error(err.message || 'Failed to generate draft')
    } finally {
      setGenerating(false)
    }
  }

  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(draftText)
      toast.success('Draft copied to clipboard')
    } catch {
      toast.error('Copy failed — select the text manually')
    }
  }

  const changeStatus = async (intro, status) => {
    setIntros(prev => prev.map(i => (i.id === intro.id ? { ...i, status } : i)))
    const { error } = await updateIntroStatus(user.id, intro.id, { status })
    if (error) toast.error('Failed to update status')
  }

  const handleConfirmMatch = async (intro, confirmed) => {
    const { error } = await confirmIntroMatch(user.id, intro.id, confirmed)
    if (error) {
      toast.error('Failed to update match')
      return
    }
    setIntros(prev => prev.map(i => {
      if (i.id !== intro.id) return i
      return confirmed
        ? { ...i, needs_confirmation: false }
        : { ...i, status: 'dismissed' }
    }))
    toast.success(confirmed ? 'Match confirmed — you can draft now' : 'Match dismissed')
  }

  const reasonFor = (intro) => {
    if (intro.match_reason) return intro.match_reason
    const company = companiesById[intro.company_id] || {}
    return computeIntroRank(intro.connection || {}, company, userContext).reason
  }

  return (
    <div className="space-y-5">
      {/* Import card */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Import your LinkedIn connections</h3>
            <p className="text-xs text-slate-400 max-w-xl">
              Your file is parsed locally in your browser. We store only name, company, position,
              connection date, and profile URL — never your email. You can delete everything anytime.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={handleFile} className="hidden" />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={!tier.canImport || importing}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors disabled:opacity-50"
            >
              Choose Connections.csv
            </button>
          </div>
        </div>

        <details className="text-xs text-slate-400">
          <summary className="cursor-pointer text-cyan-400">How to export from LinkedIn</summary>
          <ol className="list-decimal ml-5 mt-2 space-y-1">
            <li>LinkedIn → <span className="text-slate-200">Settings &amp; Privacy</span></li>
            <li>Data privacy → <span className="text-slate-200">Get a copy of your data</span></li>
            <li>Select <span className="text-slate-200">Connections</span> and request the archive</li>
            <li>Download and upload <span className="font-mono text-slate-200">Connections.csv</span> here</li>
          </ol>
        </details>

        {preview && (
          <div className="rounded-lg border border-slate-700 bg-slate-950/40 p-3 space-y-2">
            <p className="text-xs text-slate-300">
              Found <span className="font-semibold text-cyan-300">{preview.rows}</span> connections. Preview:
            </p>
            <ul className="text-[11px] text-slate-400 space-y-0.5">
              {preview.sample.map((c, idx) => (
                <li key={idx}>
                  {c.full_name}{c.company_raw ? ` — ${c.company_raw}` : ' — (no company)'}{c.position ? `, ${c.position}` : ''}
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => { setPreview(null); setPendingRows([]) }} className="px-3 py-1.5 text-xs rounded-lg text-slate-300 hover:bg-slate-800">
                Cancel
              </button>
              <button
                onClick={runImport}
                disabled={importing}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 disabled:opacity-50"
              >
                {importing ? 'Importing…' : 'Import now'}
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-800 pt-3">
          <span className="text-xs text-slate-400">
            {connectionCount} connection{connectionCount === 1 ? '' : 's'} stored
          </span>
          {connectionCount > 0 && (
            <button onClick={() => setDeleteOpen(true)} className="text-xs text-red-400 hover:text-red-300">
              Delete my network data
            </button>
          )}
        </div>
      </div>

      {/* Warm intros */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100">Warm intro paths</h3>
          <span className="text-[11px] text-slate-500">Relation data per LinkedIn export — may be stale</span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400 text-sm">Loading network…</div>
        ) : intros.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <h4 className="text-sm font-medium text-slate-200">No warm intros yet</h4>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Import your connections, then we&apos;ll surface people connected to the companies on your watchlist.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-800/60">
            {intros.map(intro => {
              const rel = intro.relation_type || 'second_degree'
              const cls = RELATION_CLS[rel] || RELATION_CLS.second_degree
              const company = companiesById[intro.company_id]
              const needsConfirm = Boolean(intro.needs_confirmation)
              const dismissed = intro.status === 'dismissed'
              return (
                <li key={intro.id} className="p-4 flex flex-col md:flex-row md:items-center gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-slate-100">
                        {intro.connection?.full_name || 'Unknown'}
                      </span>
                      <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${cls}`}>
                        {RELATION_LABELS[rel] || rel}
                      </span>
                      <span className="text-xs text-slate-500">
                        {company?.name || intro.connection?.company_raw || 'Unknown company'}
                      </span>
                      {typeof intro.confidence === 'number' && (
                        <span className="text-[10px] text-slate-500">
                          {Math.round(intro.confidence * 100)}% match
                          {intro.evidence_source ? ` · ${intro.evidence_source}` : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">{reasonFor(intro)}</p>
                    {needsConfirm && (
                      <p className="text-[11px] text-amber-300">
                        Company name is only a fuzzy match — confirm it before drafting.
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {needsConfirm ? (
                      <>
                        <button
                          onClick={() => handleConfirmMatch(intro, true)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10"
                        >
                          Confirm match
                        </button>
                        <button
                          onClick={() => handleConfirmMatch(intro, false)}
                          className="px-3 py-1.5 text-xs rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <>
                        <select
                          value={intro.status}
                          onChange={(e) => changeStatus(intro, e.target.value)}
                          className="text-xs rounded-lg border bg-slate-900 border-slate-700 text-slate-200 px-2 py-1.5 capitalize"
                        >
                          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <button
                          onClick={() => openDraft(intro)}
                          disabled={dismissed}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 disabled:opacity-50"
                        >
                          Draft intro
                        </button>
                      </>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Draft modal */}
      <AnimatePresence>
        {draftIntro && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-100">
                  Draft intro · {draftIntro.connection?.full_name || 'connection'}
                </h2>
                <button onClick={() => setDraftIntro(null)} className="text-slate-400 hover:text-white text-sm">✕</button>
              </div>

              <div className="inline-flex rounded-lg border border-slate-700 bg-slate-950/60 p-1">
                {(draftIntro.variantsAllowed || tier.draftVariants).map(vid => {
                  const v = getVariant(vid)
                  return (
                    <button
                      key={vid}
                      onClick={() => setDraftVariant(vid)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                        draftVariant === vid ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {v.label}
                    </button>
                  )
                })}
              </div>

              <textarea
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                rows={6}
                placeholder="Generate a draft, then edit it before sending."
                className="w-full px-3 py-2 text-sm rounded-lg border bg-slate-800 border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-500"
              />

              {draftWarnings.length > 0 && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-300 space-y-1">
                  {draftWarnings.map((w, i) => <p key={i}>⚠ {w}</p>)}
                </div>
              )}

              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={generateDraft}
                  disabled={generating}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 disabled:opacity-50"
                >
                  {generating ? 'Generating…' : draftText ? 'Regenerate' : 'Generate draft'}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={copyDraft}
                    disabled={!draftText}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-50"
                  >
                    Copy
                  </button>
                  <button
                    onClick={() => { changeStatus(draftIntro, 'sent'); setDraftIntro(null) }}
                    disabled={!draftText}
                    className="px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50"
                  >
                    Mark as sent
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Drafts are generated from your verified profile only. Nothing is sent automatically — copy it and send it yourself.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete confirmation */}
      <AnimatePresence>
        {deleteOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-2xl border border-red-500/30 bg-slate-900 p-6 shadow-2xl space-y-4"
            >
              <h2 className="text-lg font-bold text-red-400">Delete my network data?</h2>
              <p className="text-sm text-slate-300">
                This permanently removes all imported connections and warm-intro records for your account. This cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button onClick={() => setDeleteOpen(false)} className="px-4 py-2 text-xs rounded-lg text-slate-300 hover:bg-slate-800">Cancel</button>
                <button onClick={handleDeleteAll} className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-500 text-white">Delete everything</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
