import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables } from './database.types'
import { slotsKey } from './slots'
import { useSupabase } from './supabase'

export type WorkingHours = Tables<'working_hours'>
export type HoursRange = Pick<WorkingHours, 'weekday' | 'start_time' | 'end_time'>

export const workingHoursKey = ['working_hours'] as const

export function useWorkingHours() {
  const supabase = useSupabase()

  return useQuery({
    queryKey: workingHoursKey,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<WorkingHours[]> => {
      const { data, error } = await supabase
        .from('working_hours')
        .select('*')
        .order('weekday')
        .order('start_time')
      if (error) throw error
      return data
    },
  })
}

export function useSaveWorkingHours() {
  const supabase = useSupabase()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (hours: HoursRange[]) => {
      const { data, error } = await supabase.rpc('barber_set_working_hours', { p_hours: hours })
      if (error) throw error
      return data
    },
    onSuccess: (data) => queryClient.setQueryData(workingHoursKey, data),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: workingHoursKey }),
        queryClient.invalidateQueries({ queryKey: slotsKey }),
      ]),
  })
}
