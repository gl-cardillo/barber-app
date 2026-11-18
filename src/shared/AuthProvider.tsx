import { useEffect, useState, type ReactNode } from 'react'
import { AuthContext, type AuthState } from './auth'
import { useSupabase } from './supabase'

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = useSupabase()
  const [state, setState] = useState<AuthState>({ session: null, loading: true })

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({ session, loading: false })
    })
    return () => data.subscription.unsubscribe()
  }, [supabase])

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}
