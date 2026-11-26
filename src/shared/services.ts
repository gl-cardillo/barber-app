import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables, TablesInsert } from './database.types'
import { bookingsKey } from './bookings'
import { slotsKey } from './slots'
import { useSupabase } from './supabase'

export type Service = Tables<'services'>
export type ServiceInput = Pick<TablesInsert<'services'>, 'name' | 'description' | 'duration_minutes' | 'price_cents' | 'active'>

export const servicesKey = ['services'] as const

const FOREIGN_KEY_VIOLATION = '23503'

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

function useInvalidateServices() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: servicesKey }),
      queryClient.invalidateQueries({ queryKey: slotsKey }),
      queryClient.invalidateQueries({ queryKey: bookingsKey }),
    ])
}

export function useSaveService() {
  const supabase = useSupabase()
  const invalidate = useInvalidateServices()

  return useMutation({
    mutationFn: async ({ id, values, sortOrder }: { id?: string; values: ServiceInput; sortOrder?: number }) => {
      const query = id
        ? supabase.from('services').update(values).eq('id', id)
        : supabase.from('services').insert({ ...values, sort_order: sortOrder ?? 0 })
      const { data, error } = await query.select().single()
      if (error) throw error
      return data
    },
    onSettled: invalidate,
  })
}

export function useReorderServices() {
  const supabase = useSupabase()
  const invalidate = useInvalidateServices()

  return useMutation({
    mutationFn: async (ordered: Pick<Service, 'id' | 'sort_order'>[]) => {
      const changed = ordered
        .map((service, index) => ({ id: service.id, from: service.sort_order, to: index + 1 }))
        .filter((row) => row.from !== row.to)
      const results = await Promise.all(
        changed.map((row) => supabase.from('services').update({ sort_order: row.to }).eq('id', row.id)),
      )
      const failed = results.find((result) => result.error)
      if (failed?.error) throw failed.error
    },
    onSettled: invalidate,
  })
}

export function useDeleteService() {
  const supabase = useSupabase()
  const invalidate = useInvalidateServices()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('services').delete().eq('id', id)
      if (error?.code === FOREIGN_KEY_VIOLATION) throw new Error('SERVICE_IN_USE')
      if (error) throw error
    },
    onSettled: invalidate,
  })
}
