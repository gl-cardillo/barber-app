import { describe, expect, it } from 'vitest'
import type { Booking } from './bookings'
import { canCustomerChange, displayStatus, splitBookings } from './bookingStatus'

const now = Date.parse('2026-12-07T10:00:00Z')

const booking = (overrides: Partial<Booking>): Booking => ({
  id: 'b1',
  customer_id: 'c1',
  guest_name: null,
  guest_phone: null,
  service_id: 's1',
  starts_at: '2026-12-07T12:00:00Z',
  ends_at: '2026-12-07T12:30:00Z',
  status: 'booked',
  notes: null,
  created_at: '2026-12-01T10:00:00Z',
  cancelled_at: null,
  cancelled_by: null,
  cancel_reason: null,
  ...overrides,
})

describe('displayStatus', () => {
  it('treats a booked appointment as completed once it has ended', () => {
    expect(displayStatus(booking({}), now)).toBe('upcoming')
    expect(displayStatus(booking({ ends_at: '2026-12-07T10:00:00Z' }), now)).toBe('completed')
  })

  it('tells who cancelled', () => {
    expect(displayStatus(booking({ status: 'cancelled', cancelled_by: 'barber' }), now)).toBe('cancelled_by_barber')
    expect(displayStatus(booking({ status: 'cancelled', cancelled_by: 'customer' }), now)).toBe('cancelled_by_customer')
  })

  it('keeps no-shows', () => {
    expect(displayStatus(booking({ status: 'no_show' }), now)).toBe('no_show')
  })
})

describe('canCustomerChange', () => {
  it('allows changes until the notice period starts', () => {
    expect(canCustomerChange(booking({}), 60, now)).toBe(true)
    expect(canCustomerChange(booking({}), 120, now)).toBe(false)
    expect(canCustomerChange(booking({ starts_at: '2026-12-07T11:00:00Z' }), 60, now)).toBe(false)
  })

  it('never allows changing a cancelled booking', () => {
    expect(canCustomerChange(booking({ status: 'cancelled', cancelled_by: 'customer' }), 0, now)).toBe(false)
  })
})

describe('splitBookings', () => {
  it('sorts upcoming soonest first and past most recent first', () => {
    const list = [
      booking({ id: 'later', starts_at: '2026-12-09T09:00:00Z', ends_at: '2026-12-09T09:30:00Z' }),
      booking({ id: 'soon' }),
      booking({ id: 'old', starts_at: '2026-11-01T09:00:00Z', ends_at: '2026-11-01T09:30:00Z' }),
      booking({ id: 'recent', starts_at: '2026-12-06T09:00:00Z', ends_at: '2026-12-06T09:30:00Z' }),
      booking({ id: 'cancelled', status: 'cancelled', cancelled_by: 'customer', starts_at: '2026-12-10T09:00:00Z' }),
    ]
    const { upcoming, past } = splitBookings(list, now)
    expect(upcoming.map((item) => item.id)).toEqual(['soon', 'later'])
    expect(past.map((item) => item.id)).toEqual(['cancelled', 'recent', 'old'])
  })
})
