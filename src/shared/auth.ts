import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { useSupabase } from './supabase'

export type AuthState = {
  session: Session | null
  loading: boolean
}

export const AuthContext = createContext<AuthState | null>(null)

export function useSession() {
  const state = useContext(AuthContext)
  if (!state) throw new Error('useSession must be used inside AuthProvider')
  return state
}

export function useSignOut() {
  const supabase = useSupabase()
  const queryClient = useQueryClient()

  return async () => {
    await supabase.auth.signOut()
    queryClient.clear()
  }
}
