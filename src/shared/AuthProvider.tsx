import { useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AuthContext, type AuthState } from './auth'
import { useSupabase } from './supabase'
import { profileQuery } from './profile'
import { settingsQuery } from './settings'

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = useSupabase()
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>({ session: null, loading: true })
  const userId = state.session?.user.id

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({ session, loading: false })
    })
    return () => data.subscription.unsubscribe()
  }, [supabase])

  // every screen waits on these two, so they load alongside the page code instead of after it
  useEffect(() => {
    void queryClient.prefetchQuery(settingsQuery(supabase))
  }, [queryClient, supabase])

  useEffect(() => {
    if (userId) void queryClient.prefetchQuery(profileQuery(supabase, userId))
  }, [queryClient, supabase, userId])

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}
