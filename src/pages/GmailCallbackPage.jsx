/**
 * Gmail OAuth Callback Page
 * Handles the OAuth redirect from Google
 */

import { useEffect, useState, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { useGmail } from '../context/GmailContext'
import { supabase } from '../lib/supabase'

// Immediately capture code from URL before React can interfere
const captureCodeFromUrl = () => {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  if (code) {
    console.log('[GmailCallback] Captured code immediately:', code.substring(0, 20) + '...')
    sessionStorage.setItem('gmail_oauth_code', code)
    return code
  }
  return sessionStorage.getItem('gmail_oauth_code')
}

// Run immediately on script load
const initialCode = captureCodeFromUrl()

const GmailCallbackPage = () => {
  const { user, loading: authLoading } = useAuth()
  const { handleOAuthCallback } = useGmail()
  const [status, setStatus] = useState('processing')
  const [message, setMessage] = useState('Connecting Gmail...')
  const processedRef = useRef(false)
  const retryCountRef = useRef(0)
  const codeRef = useRef(initialCode) // Store the code in a ref

  useEffect(() => {
    const processCallback = async () => {
      // Prevent double processing
      if (processedRef.current) return

      // Get the authorization code - try multiple sources
      let params = new URLSearchParams(window.location.search)
      let code = params.get('code') || codeRef.current || sessionStorage.getItem('gmail_oauth_code')
      let error = params.get('error')

      // Clear saved code after reading
      if (code) {
        sessionStorage.removeItem('gmail_oauth_code')
      }

      console.log('=== Gmail Callback ===')
      console.log('Full URL:', window.location.href)
      console.log('Search params:', window.location.search)
      console.log('Hash:', window.location.hash)
      console.log('Code:', code ? 'YES' : 'NO')
      console.log('Error:', error)
      console.log('User:', user?.email || 'NULL')
      console.log('Auth Loading:', authLoading)

      // Handle error from Google
      if (error) {
        setStatus('error')
        const errorDesc = params.get('error_description') || error
        setMessage(`Google Error: ${errorDesc}`)
        return
      }

      // No code received - user probably navigated here directly
      if (!code) {
        // Check if this is a direct navigation (no referrer from Google)
        const isDirectNavigation = !document.referrer.includes('google.com') &&
                                   !document.referrer.includes('accounts.google')

        if (isDirectNavigation && window.location.search === '') {
          console.log('Direct navigation detected, redirecting to dashboard')
          setStatus('error')
          setMessage('Please use the "Connect Gmail" button to connect your Gmail account.')
          return
        }

        // Try to get from hash (some redirects use fragment)
        const hashParams = new URLSearchParams(window.location.hash.substring(1))
        const hashCode = hashParams.get('code')

        if (hashCode) {
          console.log('Found code in hash fragment')
          window.location.href = `${window.location.pathname}?code=${hashCode}`
          return
        }

        setStatus('error')
        setMessage('Gmail authorization failed. Please check that the redirect URI is configured correctly in Google Cloud Console.')
        console.error('No code in URL. Referrer:', document.referrer)
        return
      }

      // Still loading auth - wait
      if (authLoading) {
        setMessage('Loading authentication...')
        return
      }

      // User available - process
      if (user) {
        processedRef.current = true
        setMessage('Completing connection...')

        try {
          // Pass user directly to avoid stale closure issues
          await handleOAuthCallback(code, user)
          setStatus('success')
          setMessage('Gmail connected! Redirecting...')
          setTimeout(() => {
            window.location.href = '/'
          }, 1500)
        } catch (err) {
          console.error('OAuth callback error:', err)
          setStatus('error')
          setMessage(err?.message || 'Failed to connect Gmail')
        }
        return
      }

      // No user yet - try to get session directly
      if (!user && !authLoading && retryCountRef.current < 3) {
        retryCountRef.current++
        setMessage(`Restoring session... (attempt ${retryCountRef.current})`)

        try {
          // Try to get session directly from Supabase
          const { data: { session } } = await supabase.auth.getSession()

          if (session?.user) {
            console.log('Session restored:', session.user.email)
            // Wait a moment for context to update
            setTimeout(() => processCallback(), 500)
            return
          }
        } catch (err) {
          console.error('Session restore error:', err)
        }

        // Retry after delay
        setTimeout(() => processCallback(), 1000)
        return
      }

      // All retries exhausted - show error
      if (!user && retryCountRef.current >= 3) {
        setStatus('error')
        setMessage('Session expired. Please log in and try again.')
      }
    }

    processCallback()
  }, [user, authLoading, handleOAuthCallback])

  return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center">
      <div className="text-center max-w-md px-4">
        {status === 'processing' && (
          <div className="w-12 h-12 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        )}
        {status === 'success' && (
          <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}
        {status === 'error' && (
          <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
        )}
        <p className={`text-lg ${status === 'error' ? 'text-red-400' : 'text-white'}`}>{message}</p>
        {status === 'processing' && (
          <p className="text-gray-400 text-sm mt-2">Please wait...</p>
        )}
        {status === 'error' && (
          <div className="mt-4 space-y-2">
            <button
              onClick={() => window.location.href = '/'}
              className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
            >
              Go to Dashboard
            </button>
            <button
              onClick={() => {
                retryCountRef.current = 0
                processedRef.current = false
                setStatus('processing')
                setMessage('Retrying...')
                // Go back to dashboard and try connect again
                window.location.href = '/'
              }}
              className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
            >
              Try Again
            </button>
            <p className="text-xs text-gray-500 mt-3">
              Expected redirect: {window.location.origin}/gmail-callback
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default GmailCallbackPage
