import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { Tables } from './database.types'
import { useSupabase } from './supabase'

export type CustomerSummary = Pick<Tables<'profiles'>, 'id' | 'full_name' | 'phone' | 'email'>

export const customersKey = ['customers'] as const

export function useCustomerSearch(query: string) {
  const supabase = useSupabase()
  // postgrest filter syntax uses these characters, so they are dropped from the term
  const term = query.replace(/[,()*%"\\]/g, ' ').trim()
  const pattern = `"*${term}*"`

  return useQuery({
    queryKey: [...customersKey, 'search', term],
    enabled: term.length >= 2,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<CustomerSummary[]> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, phone, email')
        .eq('role', 'customer')
        .or(`full_name.ilike.${pattern},phone.ilike.${pattern},email.ilike.${pattern}`)
        .order('full_name')
        .limit(8)
      if (error) throw error
      return data
    },
  })
}
