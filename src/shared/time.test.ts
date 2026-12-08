import { describe, expect, it } from 'vitest'
import {
  addDaysToKey,
  dayKeyOf,
  dayKeysBetween,
  dayStartIso,
  isDayKey,
  startOfWeekKey,
  weekdayOfKey,
  zonedIso,
} from './time'

const rome = 'Europe/Rome'

describe('day keys', () => {
  it('adds days across month and year ends', () => {
    expect(addDaysToKey('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDaysToKey('2028-03-01', -1)).toBe('2028-02-29')
    expect(addDaysToKey('2026-03-29', 1)).toBe('2026-03-30')
  })

  it('validates keys', () => {
    expect(isDayKey('2026-12-07')).toBe(true)
    expect(isDayKey('2026-13-01')).toBe(false)
    expect(isDayKey('7/12/2026')).toBe(false)
    expect(isDayKey(null)).toBe(false)
  })

  it('lists days inclusively', () => {
    expect(dayKeysBetween('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
    expect(dayKeysBetween('2026-12-07', '2026-12-07')).toEqual(['2026-12-07'])
    expect(dayKeysBetween('2026-12-08', '2026-12-07')).toEqual([])
  })

  it('numbers weekdays from sunday and starts weeks on monday', () => {
    expect(weekdayOfKey('2026-12-06')).toBe(0)
    expect(weekdayOfKey('2026-12-07')).toBe(1)
    expect(startOfWeekKey('2026-12-07')).toBe('2026-12-07')
    expect(startOfWeekKey('2026-12-13')).toBe('2026-12-07')
    expect(startOfWeekKey('2027-01-01')).toBe('2026-12-28')
  })
})

describe('shop time zone', () => {
  it('finds local midnight in winter and summer', () => {
    expect(dayStartIso('2026-01-15', rome)).toBe('2026-01-14T23:00:00.000Z')
    expect(dayStartIso('2026-07-15', rome)).toBe('2026-07-14T22:00:00.000Z')
  })

  it('converts local times on the daylight saving switch', () => {
    expect(zonedIso('2026-03-29', '01:00', rome)).toBe('2026-03-29T00:00:00.000Z')
    expect(zonedIso('2026-03-29', '09:00', rome)).toBe('2026-03-29T07:00:00.000Z')
    expect(zonedIso('2026-10-25', '09:00', rome)).toBe('2026-10-25T08:00:00.000Z')
  })

  it('assigns instants to the local day', () => {
    expect(dayKeyOf('2026-07-14T22:30:00Z', rome)).toBe('2026-07-15')
    expect(dayKeyOf('2026-07-14T21:30:00Z', rome)).toBe('2026-07-14')
  })
})
