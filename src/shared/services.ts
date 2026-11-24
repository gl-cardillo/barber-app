import { useQuery } from '@tanstack/react-query'
import type { Tables } from './database.types'
import { useSupabase } from './supabase'

export type Service = Tables<'services'>

export const servicesKey = ['services'] as const

export function useAllServices() {
  const supabase = useSupabase()

  return useQuery({
    queryKey: [...servicesKey, 'all'],
    queryFn: async () => {
      const { data, error } = await supabase.from('services').select('*').order('sort_order').order('name')
      if (error) throw error
      return data
    },
  })
}

export function useActiveServices() {
  const supabase = useSupabase()

  return useQuery({
    queryKey: [...servicesKey, 'active'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('active', true)
        .order('sort_order')
        .order('name')
      if (error) throw error
      return data
    },
  })
}
