import { useMutation, useQuery } from '@tanstack/react-query'
import type { Tables } from './database.types'
import { bookingsKey, useInvalidateBookings, type Booking } from './bookings'
import { useSupabase } from './supabase'
import { addDaysToKey, dayKeyOf, dayStartIso, type DayKey } from './time'

export type AgendaBooking = Booking & {
  service: Pick<Tables<'services'>, 'name' | 'duration_minutes' | 'price_cents'> | null
  customer: Pick<Tables<'profiles'>, 'full_name' | 'phone' | 'email'> | null
}

const agendaSelect =
  '*, service:services(name, duration_minutes, price_cents), customer:profiles(full_name, phone, email)' as const

export const agendaDayKey = (day: DayKey) => [...bookingsKey, 'day', day] as const
export const agendaBookingKey = (id: string | undefined) => [...bookingsKey, 'detail', id] as const

export function useAgendaBooking(id: string | undefined) {
  const supabase = useSupabase()

  return useQuery({
    queryKey: agendaBookingKey(id),
    enabled: !!id,
    queryFn: async (): Promise<AgendaBooking | null> => {
      if (!id) return null
      const { data, error } = await supabase.from('bookings').select(agendaSelect).eq('id', id).maybeSingle()
      if (error) throw error
      return data
    },
  })
}

export function useDayAgenda(day: DayKey, timeZone: string | undefined) {
  const supabase = useSupabase()

  return useQuery({
    queryKey: agendaDayKey(day),
    enabled: !!timeZone,
    queryFn: async (): Promise<AgendaBooking[]> => {
      if (!timeZone) return []
      const { data, error } = await supabase
        .from('bookings')
        .select(agendaSelect)
        .gte('starts_at', dayStartIso(day, timeZone))
        .lt('starts_at', dayStartIso(addDaysToKey(day, 1), timeZone))
        .order('starts_at')
      if (error) throw error
      return data
    },
  })
}

export function useBookedBetween(startsAt: string | null, endsAt: string | null) {
  const supabase = useSupabase()

  return useQuery({
    queryKey: [...bookingsKey, 'between', startsAt, endsAt],
    enabled: !!startsAt && !!endsAt,
    queryFn: async (): Promise<AgendaBooking[]> => {
      if (!startsAt || !endsAt) return []
      const { data, error } = await supabase
        .from('bookings')
        .select(agendaSelect)
        .eq('status', 'booked')
        .lt('starts_at', endsAt)
        .gt('ends_at', startsAt)
        .order('starts_at')
      if (error) throw error
      return data
    },
  })
}

export function useCustomerBookings(customerId: string | undefined) {
  const supabase = useSupabase()

  return useQuery({
    queryKey: [...bookingsKey, 'customer', customerId],
    enabled: !!customerId,
    queryFn: async (): Promise<AgendaBooking[]> => {
      if (!customerId) return []
      const { data, error } = await supabase
        .from('bookings')
        .select(agendaSelect)
        .eq('customer_id', customerId)
        .order('starts_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export const agendaWeekKey = (weekStart: DayKey) => [...bookingsKey, 'week', weekStart] as const

export function useWeekCounts(weekStart: DayKey, timeZone: string | undefined) {
  const supabase = useSupabase()

  return useQuery({
    queryKey: agendaWeekKey(weekStart),
    enabled: !!timeZone,
    queryFn: async (): Promise<Map<DayKey, number>> => {
      const counts = new Map<DayKey, number>()
      if (!timeZone) return counts
      const { data, error } = await supabase
        .from('bookings')
        .select('starts_at')
        .neq('status', 'cancelled')
        .gte('starts_at', dayStartIso(weekStart, timeZone))
        .lt('starts_at', dayStartIso(addDaysToKey(weekStart, 7), timeZone))
      if (error) throw error
      for (const { starts_at } of data) {
        const day = dayKeyOf(starts_at, timeZone)
        counts.set(day, (counts.get(day) ?? 0) + 1)
      }
      return counts
    },
  })
}

export type NewBarberBooking = {
  serviceId: string
  startsAt: string
  customerId?: string
  guestName?: string
  guestPhone?: string
  notes?: string
}

export function useBarberCreateBooking() {
  const supabase = useSupabase()
  const invalidate = useInvalidateBookings()

  return useMutation({
    mutationFn: async (input: NewBarberBooking) => {
      const { data, error } = await supabase.rpc('barber_create_booking', {
        p_service_id: input.serviceId,
        p_starts_at: input.startsAt,
        p_customer_id: input.customerId,
        p_guest_name: input.guestName,
        p_guest_phone: input.guestPhone,
        p_notes: input.notes,
      })
      if (error) throw error
      return data
    },
    onSettled: invalidate,
  })
}

export function useBarberCancelBooking() {
  const supabase = useSupabase()
  const invalidate = useInvalidateBookings()

  return useMutation({
    mutationFn: async (input: { bookingId: string; reason?: string }) => {
      const { data, error } = await supabase.rpc('barber_cancel_booking', {
        p_booking_id: input.bookingId,
        p_reason: input.reason,
      })
      if (error) throw error
      return data
    },
    onSettled: invalidate,
  })
}

export function useBarberMoveBooking() {
  const supabase = useSupabase()
  const invalidate = useInvalidateBookings()

  return useMutation({
    mutationFn: async (input: { bookingId: string; startsAt: string; serviceId?: string }) => {
      const { data, error } = await supabase.rpc('barber_move_booking', {
        p_booking_id: input.bookingId,
        p_new_starts_at: input.startsAt,
        p_service_id: input.serviceId,
      })
      if (error) throw error
      return data
    },
    onSettled: invalidate,
  })
}

export function useBarberSetNoShow() {
  const supabase = useSupabase()
  const invalidate = useInvalidateBookings()

  return useMutation({
    mutationFn: async (input: { bookingId: string; noShow: boolean }) => {
      const { data, error } = await supabase.rpc('barber_set_no_show', {
        p_booking_id: input.bookingId,
        p_no_show: input.noShow,
      })
      if (error) throw error
      return data
    },
    onSettled: invalidate,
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
