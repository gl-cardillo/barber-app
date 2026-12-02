import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables } from './database.types'
import { bookingsKey } from './bookings'
import { useSupabase } from './supabase'

export type CustomerSummary = Pick<Tables<'profiles'>, 'id' | 'full_name' | 'phone' | 'email'>
export type CustomerDetail = CustomerSummary & Pick<Tables<'profiles'>, 'blocked_at'>

export const customersKey = ['customers'] as const

export type CustomerStats = CustomerSummary & {
  created_at: string
  blocked_at: string | null
  visits: number
  no_shows: number
  cancellations: number
  last_visit: string | null
  next_booking: string | null
}

// stats change with every booking, so they live under the bookings key and refresh with it
export function useCustomerStats() {
  const supabase = useSupabase()

  return useQuery({
    queryKey: [...bookingsKey, 'customers'],
    queryFn: async (): Promise<CustomerStats[]> => {
      const { data, error } = await supabase.rpc('barber_customers')
      if (error) throw error
      return data as CustomerStats[]
    },
  })
}

export function useSetCustomerBlocked() {
  const supabase = useSupabase()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: { customerId: string; blocked: boolean }) => {
      const { data, error } = await supabase.rpc('barber_set_customer_blocked', {
        p_customer_id: input.customerId,
        p_blocked: input.blocked,
      })
      if (error) throw error
      return data
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: customersKey }),
        queryClient.invalidateQueries({ queryKey: [...bookingsKey, 'customers'] }),
      ]),
  })
}

export function useCustomer(id: string | undefined) {
  const supabase = useSupabase()

  return useQuery({
    queryKey: [...customersKey, 'detail', id],
    enabled: !!id,
    queryFn: async (): Promise<CustomerDetail | null> => {
      if (!id) return null
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, phone, email, blocked_at')
        .eq('id', id)
        .eq('role', 'customer')
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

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
