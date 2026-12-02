import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { bookingsKey } from './bookings'
import { useSupabase } from './supabase'
import { addDaysToKey, dayKeysBetween, dayStartIso, startOfWeekKey, type DayKey } from './time'

export const statsPeriods = ['thisMonth', 'lastMonth', 'last30', 'last90'] as const
export type StatsPeriod = (typeof statsPeriods)[number]

export const isStatsPeriod = (value: string | null): value is StatsPeriod =>
  statsPeriods.includes(value as StatsPeriod)

export type BarberStats = {
  totals: {
    done: number
    upcoming: number
    no_shows: number
    cancelled_customer: number
    cancelled_barber: number
    revenue_cents: number
    new_customers: number
  }
  by_day: { day: DayKey; count: number }[]
  // weekday 0 = sunday
  by_slot: { weekday: number; hour: number; count: number }[]
  by_service: { name: string; count: number; revenue_cents: number }[]
}

export type DayRange = { from: DayKey; to: DayKey }

const monthStart = (key: DayKey) => `${key.slice(0, 7)}-01`
const monthEnd = (key: DayKey) => addDaysToKey(monthStart(addDaysToKey(monthStart(key), 32)), -1)

// both ends inclusive
export function periodRange(period: StatsPeriod, today: DayKey): DayRange {
  switch (period) {
    case 'thisMonth':
      return { from: monthStart(today), to: monthEnd(today) }
    case 'lastMonth': {
      const last = addDaysToKey(monthStart(today), -1)
      return { from: monthStart(last), to: last }
    }
    case 'last30':
      return { from: addDaysToKey(today, -29), to: today }
    case 'last90':
      return { from: addDaysToKey(today, -89), to: today }
  }
}

// stats change with every booking, so they live under the bookings key and refresh with it
export function useBarberStats(range: DayRange | undefined, timeZone: string | undefined) {
  const supabase = useSupabase()

  return useQuery({
    queryKey: [...bookingsKey, 'stats', range?.from, range?.to],
    enabled: !!range && !!timeZone,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<BarberStats> => {
      if (!range || !timeZone) throw new Error('missing range')
      const { data, error } = await supabase.rpc('barber_stats', {
        p_from: dayStartIso(range.from, timeZone),
        p_to: dayStartIso(addDaysToKey(range.to, 1), timeZone),
      })
      if (error) throw error
      return data as BarberStats
    },
  })
}

export type DayBucket = { from: DayKey; to: DayKey; count: number }

// long ranges are grouped by week so the bars stay readable
export function bucketByDay(byDay: BarberStats['by_day'], range: DayRange): DayBucket[] {
  const counts = new Map(byDay.map((row) => [row.day, row.count]))
  const days = dayKeysBetween(range.from, range.to)

  if (days.length <= 45) return days.map((day) => ({ from: day, to: day, count: counts.get(day) ?? 0 }))

  const buckets: DayBucket[] = []
  for (const day of days) {
    const week = startOfWeekKey(day)
    const last = buckets.at(-1)
    if (last && startOfWeekKey(last.from) === week) {
      last.to = day
      last.count += counts.get(day) ?? 0
    } else {
      buckets.push({ from: day, to: day, count: counts.get(day) ?? 0 })
    }
  }
  return buckets
}
