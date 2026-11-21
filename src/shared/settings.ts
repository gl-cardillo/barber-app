import { useQuery } from '@tanstack/react-query'
import type { Tables } from './database.types'
import { useSupabase } from './supabase'

export type ShopSettings = Tables<'settings'>

export const settingsKey = ['settings'] as const

export function useShopSettings() {
  const supabase = useSupabase()

  return useQuery({
    queryKey: settingsKey,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from('settings').select('*').single()
      if (error) throw error
      return data
    },
  })
}
