import { createContext, useContext, useState, useEffect } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'

const AuthContext = createContext({})

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [userRole, setUserRole] = useState(null)
  const [loading, setLoading] = useState(true)

  // MFA state for post-OAuth verification
  const [mfaPending, setMfaPending] = useState(false)
  const [mfaFactorId, setMfaFactorId] = useState(null)

  // Check if user is super admin (by role or email)
  const isSuperAdmin = userRole === 'super_admin' || user?.email === 'bazedmmii@gmail.com'

  // Fetch user role from database
  const fetchUserRole = async (userId) => {
    if (!supabase) return 'user'

    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle() // Use maybeSingle to avoid error when no row found

      // Handle table not found or no rows
      if (error) {
        console.log('User role fetch:', error.message)
        return 'user'
      }

      return data?.role || 'user'
    } catch (err) {
      console.error('Error fetching user role:', err)
      return 'user'
    }
  }

  // Initialize auth state
  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setLoading(false)
      return
    }

    // Hard timeout - no matter what, stop loading after 5s
    const hardTimeout = setTimeout(() => {
      console.log('Auth hard timeout - stopping loading')
      setLoading(false)
    }, 5000)

    // Clean up OAuth tokens from URL (after Google/OAuth login)
    const cleanupAuthUrl = () => {
      // Clean up hash tokens (implicit flow)
      if (window.location.hash && window.location.hash.includes('access_token')) {
        const cleanUrl = window.location.pathname
        window.history.replaceState(null, '', cleanUrl || '/')
      }
      // Clean up code parameter (PKCE flow)
      if (window.location.search && window.location.search.includes('code=')) {
        window.history.replaceState(null, '', window.location.pathname || '/')
      }
    }

    // Get initial session
    const initAuth = async () => {
      try {
        // Check if this is an OAuth callback with code
        const urlParams = new URLSearchParams(window.location.search)
        const code = urlParams.get('code')
        const errorParam = urlParams.get('error')

        if (errorParam) {
          console.error('[Auth] OAuth error:', errorParam, urlParams.get('error_description'))
          cleanupAuthUrl()
        }

        let session = null
        let error = null

        // If we have a code, try to exchange it first
        if (code) {
          console.log('[Auth] OAuth code detected, exchanging...')

          try {
            const { data: exchangeData, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

            if (exchangeError) {
              console.error('[Auth] Exchange error:', exchangeError.message)
              cleanupAuthUrl()
            } else if (exchangeData?.session) {
              console.log('[Auth] Exchange successful:', exchangeData.session.user?.email)
              session = exchangeData.session
              cleanupAuthUrl()
            }
          } catch (err) {
            console.error('[Auth] Exchange exception:', err.message)
            cleanupAuthUrl()
          }
        }

        // If no session from code exchange, try getting existing session
        if (!session) {
          const result = await supabase.auth.getSession()
          session = result.data?.session
          error = result.error
        }

        if (error) {
          console.error('Session error:', error)
          clearTimeout(hardTimeout)
          setLoading(false)
          return
        }

        if (session?.user) {
          setUser(session.user)
          // Clean up URL after successful OAuth login
          cleanupAuthUrl()

          // Check if MFA is enabled and needs verification (for OAuth logins)
          try {
            const { data: factorsData } = await supabase.auth.mfa.listFactors()
            const totpFactor = factorsData?.totp?.[0]

            if (totpFactor) {
              // Check current assurance level
              const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()

              if (aalData?.currentLevel !== 'aal2') {
                // MFA is enabled but not verified yet
                setMfaPending(true)
                setMfaFactorId(totpFactor.id)
              }
            }
          } catch (mfaErr) {
            console.log('MFA check skipped:', mfaErr)
          }

          // Check super admin by email first (non-blocking role fetch)
          if (session.user.email === 'bazedmmii@gmail.com') {
            setUserRole('super_admin')
          } else {
            // Don't await - let it happen in background
            fetchUserRole(session.user.id).then(role => setUserRole(role))
          }
        }
        clearTimeout(hardTimeout)
      } catch (error) {
        console.error('Error initializing auth:', error)
        clearTimeout(hardTimeout)
      } finally {
        setLoading(false)
      }
    }

    initAuth()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          setUser(session.user)
          // Clean up URL after OAuth login
          if (event === 'SIGNED_IN') {
            cleanupAuthUrl()
          }
          // Check super admin by email first (non-blocking role fetch)
          if (session.user.email === 'bazedmmii@gmail.com') {
            setUserRole('super_admin')
          } else {
            // Don't await - let it happen in background
            fetchUserRole(session.user.id).then(role => setUserRole(role))
          }
        } else {
          setUser(null)
          setUserRole(null)
        }
        setLoading(false)
      }
    )

    return () => {
      clearTimeout(hardTimeout)
      subscription?.unsubscribe()
    }
  }, [])

  // Sign up with email and password
  const signUp = async (email, password, fullName) => {
    if (!supabase) {
      return { error: { message: 'Supabase not configured' } }
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          }
        }
      })

      if (error) throw error

      // If this is the super admin email, set their role
      if (data.user && email.toLowerCase() === 'bazedmmii@gmail.com') {
        await supabase.from('user_roles').upsert({
          user_id: data.user.id,
          role: 'super_admin',
          email: email.toLowerCase()
        })
      } else if (data.user) {
        // Create default user role
        await supabase.from('user_roles').upsert({
          user_id: data.user.id,
          role: 'user',
          email: email.toLowerCase()
        })
      }

      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  // Sign in with email and password
  const signIn = async (email, password) => {
    if (!supabase) {
      return { error: { message: 'Supabase not configured' } }
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) throw error

      // Check if MFA is enabled
      const { data: factorsData } = await supabase.auth.mfa.listFactors()
      const totpFactor = factorsData?.totp?.[0]

      if (totpFactor) {
        // MFA is enabled, return flag to prompt for code
        return {
          data,
          error: null,
          mfaRequired: true,
          factorId: totpFactor.id
        }
      }

      return { data, error: null, mfaRequired: false }
    } catch (error) {
      return { data: null, error }
    }
  }

  // Verify MFA code
  const verifyMFA = async (factorId, code) => {
    if (!supabase) {
      return { error: { message: 'Supabase not configured' } }
    }

    try {
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId
      })

      if (challengeError) throw challengeError

      const { data, error } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code
      })

      if (error) throw error

      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  // Sign out
  const signOut = async () => {
    if (!supabase) return

    try {
      await supabase.auth.signOut()
      setUser(null)
      setUserRole(null)
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  // Reset password
  const resetPassword = async (email) => {
    if (!supabase) {
      return { error: { message: 'Supabase not configured' } }
    }

    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      })

      if (error) throw error

      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  // Update password
  const updatePassword = async (newPassword) => {
    if (!supabase) {
      return { error: { message: 'Supabase not configured' } }
    }

    try {
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword
      })

      if (error) throw error

      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  // Sign in with Google
  const signInWithGoogle = async () => {
    if (!supabase) {
      return { error: { message: 'Supabase not configured' } }
    }

    try {
      // Use current origin for redirect (localhost or production)
      const redirectUrl = `${window.location.origin}/`
      console.log('OAuth redirectTo:', redirectUrl) // Debug log

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            prompt: 'select_account'
          }
        }
      })

      if (error) throw error
      return { data, error: null }
    } catch (error) {
      return { data: null, error }
    }
  }

  // Complete MFA verification (for post-OAuth flow)
  const completeMFAVerification = async (code) => {
    if (!mfaFactorId) return { error: { message: 'No MFA factor found' } }

    const result = await verifyMFA(mfaFactorId, code)

    if (!result.error) {
      setMfaPending(false)
      setMfaFactorId(null)
    }

    return result
  }

  const value = {
    user,
    userRole,
    isSuperAdmin,
    loading,
    signUp,
    signIn,
    verifyMFA,
    completeMFAVerification,
    mfaPending,
    mfaFactorId,
    signInWithGoogle,
    signOut,
    resetPassword,
    updatePassword,
    isAuthenticated: !!user && !mfaPending
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthContext
