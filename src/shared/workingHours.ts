import { useQuery } from '@tanstack/react-query'
import type { Tables } from './database.types'
import { useSupabase } from './supabase'

export type WorkingHours = Tables<'working_hours'>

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
