import { describe, expect, it } from 'vitest'
import { bucketByDay, periodRange } from './stats'

describe('periodRange', () => {
  it('covers the whole current month', () => {
    expect(periodRange('thisMonth', '2026-12-07')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(periodRange('thisMonth', '2028-02-10')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
  })

  it('goes back across the year for last month', () => {
    expect(periodRange('lastMonth', '2027-01-15')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(periodRange('lastMonth', '2026-03-31')).toEqual({ from: '2026-02-01', to: '2026-02-28' })
  })

  it('counts rolling periods including today', () => {
    expect(periodRange('last30', '2026-12-07')).toEqual({ from: '2026-11-08', to: '2026-12-07' })
    expect(periodRange('last90', '2026-12-07')).toEqual({ from: '2026-09-09', to: '2026-12-07' })
  })
})

describe('bucketByDay', () => {
  const byDay = [
    { day: '2026-12-01', count: 3 },
    { day: '2026-12-03', count: 2 },
  ]

  it('gives one bucket per day for short ranges, filling gaps with zero', () => {
    const buckets = bucketByDay(byDay, { from: '2026-12-01', to: '2026-12-04' })
    expect(buckets.map((bucket) => bucket.count)).toEqual([3, 0, 2, 0])
    expect(buckets.every((bucket) => bucket.from === bucket.to)).toBe(true)
  })

  it('groups long ranges into monday-to-sunday weeks without losing counts', () => {
    const range = { from: '2026-09-09', to: '2026-12-07' }
    const counts = [
      { day: '2026-09-09', count: 1 },
      { day: '2026-09-13', count: 1 },
      { day: '2026-09-14', count: 4 },
      { day: '2026-12-07', count: 2 },
    ]
    const buckets = bucketByDay(counts, range)
    expect(buckets[0]).toEqual({ from: '2026-09-09', to: '2026-09-13', count: 2 })
    expect(buckets[1]).toEqual({ from: '2026-09-14', to: '2026-09-20', count: 4 })
    expect(buckets.at(-1)).toEqual({ from: '2026-12-07', to: '2026-12-07', count: 2 })
    expect(buckets.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(8)
  })
})
