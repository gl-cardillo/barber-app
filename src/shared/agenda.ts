import { useQuery } from '@tanstack/react-query'
import type { Tables } from './database.types'
import { bookingsKey, type Booking } from './bookings'
import { useSupabase } from './supabase'
import { addDaysToKey, dayStartIso, type DayKey } from './time'

export type AgendaBooking = Booking & {
  service: Pick<Tables<'services'>, 'name' | 'duration_minutes' | 'price_cents'> | null
  customer: Pick<Tables<'profiles'>, 'full_name' | 'phone'> | null
}

export const agendaDayKey = (day: DayKey) => [...bookingsKey, 'day', day] as const

export function useDayAgenda(day: DayKey, timeZone: string | undefined) {
  const supabase = useSupabase()

  return useQuery({
    queryKey: agendaDayKey(day),
    enabled: !!timeZone,
    queryFn: async (): Promise<AgendaBooking[]> => {
      if (!timeZone) return []
      const { data, error } = await supabase
        .from('bookings')
        .select(
          '*, service:services(name, duration_minutes, price_cents), customer:profiles(full_name, phone)',
        )
        .gte('starts_at', dayStartIso(day, timeZone))
        .lt('starts_at', dayStartIso(addDaysToKey(day, 1), timeZone))
        .order('starts_at')
      if (error) throw error
      return data
    },
  })
}

export const customerName = (booking: AgendaBooking) =>
  booking.customer?.full_name?.trim() || booking.guest_name?.trim() || null

export const customerPhone = (booking: AgendaBooking) => booking.customer?.phone ?? booking.guest_phone

export function splitAgenda(bookings: AgendaBooking[]) {
  return {
    active: bookings.filter((booking) => booking.status !== 'cancelled'),
    cancelled: bookings.filter((booking) => booking.status === 'cancelled'),
  }
}
