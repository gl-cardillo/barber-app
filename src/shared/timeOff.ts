import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables } from './database.types'
import { slotsKey } from './slots'
import { useSupabase } from './supabase'
import { addDaysToKey, dayStartIso, type DayKey } from './time'

export type TimeOff = Tables<'time_off'>

export const timeOffKey = ['timeOff'] as const

export function useDayTimeOff(day: DayKey, timeZone: string | undefined) {
  const supabase = useSupabase()

  return useQuery({
    queryKey: [...timeOffKey, 'day', day],
    enabled: !!timeZone,
    queryFn: async (): Promise<TimeOff[]> => {
      if (!timeZone) return []
      const { data, error } = await supabase
        .from('time_off')
        .select('*')
        .lt('starts_at', dayStartIso(addDaysToKey(day, 1), timeZone))
        .gt('ends_at', dayStartIso(day, timeZone))
        .order('starts_at')
      if (error) throw error
      return data
    },
  })
}

export function useUpcomingTimeOff() {
  const supabase = useSupabase()

  return useQuery({
    queryKey: [...timeOffKey, 'upcoming'],
    queryFn: async (): Promise<TimeOff[]> => {
      const { data, error } = await supabase
        .from('time_off')
        .select('*')
        .gt('ends_at', new Date().toISOString())
        .order('starts_at')
      if (error) throw error
      return data
    },
  })
}

function useInvalidateTimeOff() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: timeOffKey }),
      queryClient.invalidateQueries({ queryKey: slotsKey }),
    ])
}

export function useCreateTimeOff() {
  const supabase = useSupabase()
  const invalidate = useInvalidateTimeOff()

  return useMutation({
    mutationFn: async (input: { startsAt: string; endsAt: string; reason?: string }) => {
      const { data, error } = await supabase
        .from('time_off')
        .insert({ starts_at: input.startsAt, ends_at: input.endsAt, reason: input.reason ?? null })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSettled: invalidate,
  })
}

export function useDeleteTimeOff() {
  const supabase = useSupabase()
  const invalidate = useInvalidateTimeOff()

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('time_off').delete().eq('id', id)
      if (error) throw error
    },
    onSettled: invalidate,
  })
}
