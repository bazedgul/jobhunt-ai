/**
 * AI Outreach Page
 * Dashboard for AI Outbound Sales Agent (Intent Prediction Phase 2)
 * ADMIN ONLY - Freelancing Section
 */

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import {
  OutreachStatsPanel,
  RepliesNeedingAttention,
  OutreachQueueTable,
  OutreachSettingsModal,
  EmailPreviewModal,
  MeetingBookingModal,
} from '../components/intentPrediction/outreach'

const Icons = {
  robot: (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="11" width="18" height="10" rx="2"/>
      <circle cx="12" cy="5" r="2"/>
      <path d="M12 7v4"/>
      <line x1="8" y1="16" x2="8" y2="16"/>
      <line x1="16" y1="16" x2="16" y2="16"/>
    </svg>
  ),
  mail: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  send: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  reply: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>
    </svg>
  ),
  calendar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  dollar: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  settings: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  refresh: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
    </svg>
  ),
  play: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="5 3 19 12 5 21 5 3"/>
    </svg>
  ),
  pause: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>
    </svg>
  ),
  back: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
    </svg>
  ),
}

function AIOutreachPage({ setActiveTab }) {
  const { isDark } = useTheme()
  const { user, isSuperAdmin } = useAuth()

  // State
  const [stats, setStats] = useState({
    totalSent: 0,
    opened: 0,
    replied: 0,
    meetings: 0,
    closed: 0,
    pendingQueue: 0,
    todaySent: 0,
    openRate: 0,
    replyRate: 0,
  })
  const [repliesNeedingAttention, setRepliesNeedingAttention] = useState([])
  const [outreachQueue, setOutreachQueue] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isPaused, setIsPaused] = useState(false)

  // Modals
  const [showSettings, setShowSettings] = useState(false)
  const [selectedOutreach, setSelectedOutreach] = useState(null)
  const [showMeetingBooking, setShowMeetingBooking] = useState(null)

  // Redirect non-admin users
  useEffect(() => {
    if (!isSuperAdmin && setActiveTab) {
      setActiveTab('dashboard')
    }
  }, [isSuperAdmin, setActiveTab])

  // Load data
  useEffect(() => {
    if (user) {
      loadDashboardData()
    }
  }, [user])

  const loadDashboardData = async () => {
    if (!user) return

    try {
      // Load stats
      const { data: statsData } = await supabase
        .from('intent_outreach_stats')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
        .order('date', { ascending: false })

      if (statsData && statsData.length > 0) {
        const totals = statsData.reduce((acc, day) => ({
          totalSent: acc.totalSent + (day.emails_sent || 0),
          opened: acc.opened + (day.opens || 0),
          replied: acc.replied + (day.replies || 0),
          meetings: acc.meetings + (day.meetings_booked || 0),
          closed: acc.closed + (day.deals_closed || 0),
        }), { totalSent: 0, opened: 0, replied: 0, meetings: 0, closed: 0 })

        const today = statsData[0] || {}
        setStats({
          ...totals,
          todaySent: today.emails_sent || 0,
          pendingQueue: 0,
          openRate: totals.totalSent > 0 ? Math.round((totals.opened / totals.totalSent) * 100) : 0,
          replyRate: totals.totalSent > 0 ? Math.round((totals.replied / totals.totalSent) * 100) : 0,
        })
      }

      // Load replies needing attention
      const { data: repliesData } = await supabase
        .from('intent_outreach')
        .select(`
          *,
          contact:intent_company_contacts(name, email, job_title),
          company:intent_companies(company_name, industry)
        `)
        .eq('user_id', user.id)
        .eq('status', 'replied')
        .is('ai_response_sent', false)
        .order('replied_at', { ascending: false })
        .limit(10)

      setRepliesNeedingAttention(repliesData || [])

      // Load outreach queue
      const { data: queueData } = await supabase
        .from('intent_outreach')
        .select(`
          *,
          contact:intent_company_contacts(name, email, job_title),
          company:intent_companies(company_name, industry)
        `)
        .eq('user_id', user.id)
        .in('status', ['queued', 'sent', 'opened', 'replied', 'pending_approval'])
        .order('created_at', { ascending: false })
        .limit(50)

      setOutreachQueue(queueData || [])
      setStats(prev => ({ ...prev, pendingQueue: (queueData || []).filter(o => o.status === 'queued').length }))

      // Load settings for pause state
      const { data: settings } = await supabase
        .from('intent_outreach_settings')
        .select('is_paused')
        .eq('user_id', user.id)
        .single()

      if (settings) {
        setIsPaused(settings.is_paused || false)
      }

    } catch (error) {
      console.error('Error loading dashboard data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await loadDashboardData()
    setIsRefreshing(false)
  }

  const togglePause = async () => {
    const newState = !isPaused
    setIsPaused(newState)

    await supabase
      .from('intent_outreach_settings')
      .upsert({
        user_id: user.id,
        is_paused: newState,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })
  }

  if (isLoading) {
    return (
      <div className={`min-h-screen p-6 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
            <div className="grid grid-cols-6 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-xl" />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-6">
              <div className="col-span-2 h-64 bg-gray-200 dark:bg-gray-700 rounded-xl" />
              <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen p-6 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('intentPrediction')}
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
            >
              {Icons.back}
            </button>
            <div className={`p-2 rounded-xl ${isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
              {Icons.robot}
            </div>
            <div>
              <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                AI Outreach Agent
              </h1>
              <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                Automated outbound sales powered by AI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'} ${isRefreshing ? 'opacity-50' : ''}`}
              title="Refresh data"
            >
              <span className={isRefreshing ? 'animate-spin inline-block' : ''}>
                {Icons.refresh}
              </span>
            </button>
            <button
              onClick={togglePause}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                isPaused
                  ? 'bg-green-500 text-white hover:bg-green-600'
                  : isDark ? 'bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30' : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
              }`}
            >
              {isPaused ? Icons.play : Icons.pause}
              {isPaused ? 'Resume' : 'Pause'}
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}
              title="Settings"
            >
              {Icons.settings}
            </button>
          </div>
        </div>

        {/* Stats Overview */}
        <OutreachStatsPanel stats={stats} />

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          {/* Replies Needing Attention */}
          <div className="lg:col-span-2">
            <RepliesNeedingAttention
              replies={repliesNeedingAttention}
              onSelect={setSelectedOutreach}
              onBookMeeting={setShowMeetingBooking}
              onRefresh={handleRefresh}
            />
          </div>

          {/* Queue Summary */}
          <div>
            <div className={`
              rounded-xl overflow-hidden
              ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border
            `}>
              <div className={`
                flex items-center justify-between p-4 border-b
                ${isDark ? 'border-gray-700' : 'border-gray-200'}
              `}>
                <div className="flex items-center gap-2">
                  {Icons.mail}
                  <h2 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Queue Status
                  </h2>
                </div>
                <span className={`
                  px-2 py-0.5 text-xs font-medium rounded-full
                  ${isPaused
                    ? isDark ? 'bg-yellow-500/20 text-yellow-400' : 'bg-yellow-100 text-yellow-700'
                    : isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'
                  }
                `}>
                  {isPaused ? 'Paused' : 'Active'}
                </span>
              </div>

              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Pending Emails</span>
                  <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.pendingQueue}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Sent Today</span>
                  <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.todaySent}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Open Rate</span>
                  <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.openRate}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Reply Rate</span>
                  <span className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{stats.replyRate}%</span>
                </div>
              </div>
            </div>

            {/* Quick Tip */}
            <div className={`
              mt-4 p-4 rounded-xl
              ${isDark ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-indigo-50 border-indigo-200'} border
            `}>
              <p className={`text-sm ${isDark ? 'text-indigo-300' : 'text-indigo-700'}`}>
                <strong>Tip:</strong> Reply rate above 10% is excellent! Focus on personalizing your outreach for better results.
              </p>
            </div>
          </div>
        </div>

        {/* Full Queue Table */}
        <div className="mt-6">
          <OutreachQueueTable
            queue={outreachQueue}
            onSelect={setSelectedOutreach}
            onRefresh={handleRefresh}
          />
        </div>
      </div>

      {/* Modals */}
      <OutreachSettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
      />
      <EmailPreviewModal
        isOpen={!!selectedOutreach}
        onClose={() => setSelectedOutreach(null)}
        outreach={selectedOutreach}
        onRefresh={handleRefresh}
      />
      <MeetingBookingModal
        isOpen={!!showMeetingBooking}
        onClose={() => setShowMeetingBooking(null)}
        outreach={showMeetingBooking}
        onRefresh={handleRefresh}
      />
    </div>
  )
}

export default AIOutreachPage
