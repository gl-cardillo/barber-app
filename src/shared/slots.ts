import { useQuery } from '@tanstack/react-query'
import type { Database } from './database.types'
import { dayKeyOf, type DayKey } from './time'
import { useSupabase } from './supabase'

export type Slot = Database['public']['Functions']['get_available_slots']['Returns'][number]

export const slotsKey = ['slots'] as const

// excludeBookingId frees that booking's own time, for moving it
export function useAvailableSlots(serviceId: string | undefined, from: DayKey, to: DayKey, excludeBookingId?: string) {
  const supabase = useSupabase()

  return useQuery({
    queryKey: [...slotsKey, serviceId, from, to, excludeBookingId],
    enabled: !!serviceId,
    staleTime: 15_000,
    queryFn: async () => {
      if (!serviceId) return []
      const { data, error } = await supabase.rpc('get_available_slots', {
        p_service_id: serviceId,
        p_from: from,
        p_to: to,
        p_exclude_booking: excludeBookingId,
      })
      if (error) throw error
      return data
    },
  })
}

export function groupSlotsByDay(slots: Slot[], timeZone: string) {
  const byDay = new Map<DayKey, Slot[]>()
  for (const slot of slots) {
    const key = dayKeyOf(slot.slot_start, timeZone)
    byDay.set(key, [...(byDay.get(key) ?? []), slot])
  }
  return byDay
}
