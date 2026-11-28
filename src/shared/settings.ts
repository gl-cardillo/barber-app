import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables, TablesUpdate } from './database.types'
import { slotsKey } from './slots'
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

export function useUpdateSettings() {
  const supabase = useSupabase()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (values: Omit<TablesUpdate<'settings'>, 'id'>) => {
      const { data, error } = await supabase.from('settings').update(values).eq('id', true).select().single()
      if (error) throw error
      return data
    },
    onSuccess: (data) => queryClient.setQueryData(settingsKey, data),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: settingsKey }),
        queryClient.invalidateQueries({ queryKey: slotsKey }),
      ]),
  })
}
