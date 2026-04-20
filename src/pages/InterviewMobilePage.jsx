// Interview Mobile Companion Page
// This page receives answers from the Interview AI Assistant via QR code scan

import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'

export default function InterviewMobilePage() {
  // Get session ID from URL params
  const urlParams = new URLSearchParams(window.location.search)
  const sessionId = urlParams.get('session')
  const [answers, setAnswers] = useState([])
  const [connected, setConnected] = useState(false)
  const [lastUpdate, setLastUpdate] = useState(null)
  const [error, setError] = useState(null)
  const lastFetchedId = useRef(null)

  useEffect(() => {
    if (!sessionId) return

    console.log('📱 Mobile companion connected to session:', sessionId)
    setConnected(true)

    // Initial fetch
    fetchAnswers()

    // Poll for new answers every 2 seconds
    const pollInterval = setInterval(() => {
      fetchAnswers()
    }, 2000)

    return () => clearInterval(pollInterval)
  }, [sessionId])

  const fetchAnswers = async () => {
    try {
      if (!supabase) {
        setError('Database not configured')
        return
      }

      const { data, error: fetchError } = await supabase
        .from('interview_answers')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false })
        .limit(20)

      if (fetchError) {
        // Table might not exist yet
        if (fetchError.code === '42P01') {
          setError('Mobile mode not set up. Run database migration first.')
        } else {
          console.error('Fetch error:', fetchError)
        }
        return
      }

      if (data && data.length > 0) {
        // Check if there's a new answer
        if (data[0].id !== lastFetchedId.current) {
          lastFetchedId.current = data[0].id
          setLastUpdate(new Date())
          // Vibrate on new answer (mobile)
          if (navigator.vibrate) {
            navigator.vibrate(200)
          }
        }
        setAnswers(data)
        setError(null)
      }
    } catch (e) {
      console.error('Error fetching answers:', e)
    }
  }

  if (!sessionId) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-500 mb-4">Invalid Session</h1>
          <p className="text-gray-400">
            Please scan the QR code from the Interview AI Assistant in Google Meet.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <div className="sticky top-0 bg-gray-900 border-b border-gray-800 p-4 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold flex items-center gap-2">
              <span className="text-cyan-400">🎤</span>
              Interview AI
            </h1>
            <p className="text-xs text-gray-500">Mobile Companion</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`}></span>
            <span className="text-xs text-gray-400">
              {connected ? 'Connected' : 'Connecting...'}
            </span>
          </div>
        </div>
        {lastUpdate && (
          <p className="text-xs text-gray-600 mt-1">
            Last update: {lastUpdate.toLocaleTimeString()}
          </p>
        )}
      </div>

      {/* Answers List */}
      <div className="p-4 space-y-4">
        {error ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">⚠️</div>
            <h2 className="text-lg font-semibold text-red-400 mb-2">
              Setup Required
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              {error}
            </p>
            <div className="p-4 bg-gray-900 rounded-lg border border-gray-800 text-left">
              <p className="text-xs text-gray-400 mb-2">Run this SQL in Supabase:</p>
              <code className="text-cyan-400 text-xs block whitespace-pre-wrap">
{`CREATE TABLE interview_answers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE interview_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own answers"
  ON interview_answers FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Anyone can read by session"
  ON interview_answers FOR SELECT
  USING (true);`}
              </code>
            </div>
          </div>
        ) : answers.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">📱</div>
            <h2 className="text-lg font-semibold text-gray-400 mb-2">
              Waiting for answers...
            </h2>
            <p className="text-sm text-gray-600">
              When a question is detected in Google Meet,<br />
              the AI answer will appear here.
            </p>
            <div className="mt-6 p-4 bg-gray-900 rounded-lg border border-gray-800">
              <p className="text-xs text-gray-500 mb-2">Session ID:</p>
              <code className="text-cyan-400 text-xs break-all">{sessionId}</code>
            </div>
          </div>
        ) : (
          answers.map((item, index) => (
            <div key={item.id || index} className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
              {/* Question */}
              <div className="p-3 bg-gray-800 border-b border-gray-700">
                <p className="text-xs text-yellow-500 font-semibold mb-1">QUESTION</p>
                <p className="text-white text-sm">{item.question}</p>
              </div>

              {/* Answer */}
              <div className="p-4">
                <p className="text-xs text-cyan-400 font-semibold mb-2">SUGGESTED ANSWER</p>
                <div className="text-gray-200 text-sm whitespace-pre-wrap leading-relaxed">
                  {item.answer}
                </div>
              </div>

              {/* Time */}
              <div className="px-4 pb-3">
                <p className="text-xs text-gray-600">
                  {new Date(item.created_at).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 p-3 text-center">
        <p className="text-xs text-gray-500">
          JobHunt<span className="text-cyan-400">AI</span> • Keep this page open during interview
        </p>
      </div>
    </div>
  )
}
