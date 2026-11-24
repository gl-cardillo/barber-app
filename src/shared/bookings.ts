import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables } from './database.types'
import { useSession } from './auth'
import { slotsKey } from './slots'
import { useSupabase } from './supabase'

export type Booking = Tables<'bookings'>

export type BookingWithService = Booking & {
  service: Pick<Tables<'services'>, 'name' | 'duration_minutes' | 'price_cents'> | null
}

export const bookingsKey = ['bookings'] as const
const myBookingsKey = (userId: string | undefined) => [...bookingsKey, 'mine', userId] as const

export function useMyBookings() {
  const supabase = useSupabase()
  const { session } = useSession()
  const userId = session?.user.id

  return useQuery({
    queryKey: myBookingsKey(userId),
    enabled: !!userId,
    queryFn: async (): Promise<BookingWithService[]> => {
      if (!userId) return []
      const { data, error } = await supabase
        .from('bookings')
        .select('*, service:services(name, duration_minutes, price_cents)')
        .eq('customer_id', userId)
        .order('starts_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useInvalidateBookings() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: bookingsKey }),
      queryClient.invalidateQueries({ queryKey: slotsKey }),
    ])
}

export function useBookSlot() {
  const supabase = useSupabase()
  const invalidate = useInvalidateBookings()

  return useMutation({
    mutationFn: async (input: { serviceId: string; startsAt: string; notes?: string }) => {
      const { data, error } = await supabase.rpc('book_slot', {
        p_service_id: input.serviceId,
        p_starts_at: input.startsAt,
        p_notes: input.notes,
      })
      if (error) throw error
      return data
    },
    onSettled: invalidate,
  })
}

export function useCancelBooking() {
  const supabase = useSupabase()
  const invalidate = useInvalidateBookings()

  return useMutation({
    mutationFn: async (bookingId: string) => {
      const { data, error } = await supabase.rpc('cancel_booking', { p_booking_id: bookingId })
      if (error) throw error
      return data
    },
    onSettled: invalidate,
  })
}

export function useRescheduleBooking() {
  const supabase = useSupabase()
  const invalidate = useInvalidateBookings()

  return useMutation({
    mutationFn: async (input: { bookingId: string; startsAt: string }) => {
      const { data, error } = await supabase.rpc('reschedule_booking', {
        p_booking_id: input.bookingId,
        p_new_starts_at: input.startsAt,
      })
      if (error) throw error
      return data
    },
    onSettled: invalidate,
  })
}
