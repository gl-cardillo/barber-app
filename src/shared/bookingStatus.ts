import type { Booking } from './bookings'

export type DisplayStatus = 'upcoming' | 'completed' | 'no_show' | 'cancelled_by_customer' | 'cancelled_by_barber'

export function displayStatus(booking: Booking, now = Date.now()): DisplayStatus {
  switch (booking.status) {
    case 'cancelled':
      return booking.cancelled_by === 'barber' ? 'cancelled_by_barber' : 'cancelled_by_customer'
    case 'no_show':
      return 'no_show'
    case 'completed':
      return 'completed'
    case 'booked':
      return Date.parse(booking.ends_at) > now ? 'upcoming' : 'completed'
  }
}

export const canCustomerChange = (booking: Booking, cancelNoticeMinutes: number, now = Date.now()) =>
  booking.status === 'booked' && Date.parse(booking.starts_at) - cancelNoticeMinutes * 60_000 > now

export function splitBookings<T extends Booking>(bookings: T[], now = Date.now()) {
  const upcoming = bookings
    .filter((booking) => displayStatus(booking, now) === 'upcoming')
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
  const past = bookings
    .filter((booking) => displayStatus(booking, now) !== 'upcoming')
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at))
  return { upcoming, past }
}
