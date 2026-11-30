import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Enums, Tables } from './database.types'
import { profileKey } from './profile'
import { useSupabase } from './supabase'

export const isDemo = import.meta.env.VITE_DEMO === 'true'

export function useDemoSignIn() {
  const supabase = useSupabase()

  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.signInAnonymously()
      if (error) throw error
    },
  })
}

export function useDemoSwitchRole() {
  const supabase = useSupabase()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (role: Enums<'user_role'>) => {
      // demo_set_role only exists in the demo database, so it is not in the generated types
      const untyped = supabase as unknown as SupabaseClient
      const { data, error } = await untyped.rpc('demo_set_role', { p_role: role })
      if (error) throw error
      return data as Tables<'profiles'>
    },
    onSuccess: (profile) => {
      queryClient.clear()
      queryClient.setQueryData(profileKey(profile.id), profile)
    },
  })
}
