import { describe, expect, it } from 'vitest'
import { slotTimes } from './bookingForm'

describe('slotTimes', () => {
  it('builds start and end in the shop time zone', () => {
    expect(slotTimes('2026-12-07', '09:30', 45, 'Europe/Rome')).toEqual({
      startsAt: '2026-12-07T08:30:00.000Z',
      endsAt: '2026-12-07T09:15:00.000Z',
    })
  })

  it('needs a valid day, time and duration', () => {
    expect(slotTimes('2026-13-07', '09:30', 45, 'Europe/Rome')).toBeNull()
    expect(slotTimes('2026-12-07', '9:30', 45, 'Europe/Rome')).toBeNull()
    expect(slotTimes('2026-12-07', '09:30', undefined, 'Europe/Rome')).toBeNull()
  })
})
