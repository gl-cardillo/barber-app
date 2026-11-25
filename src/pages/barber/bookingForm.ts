import { isDayKey, zonedIso } from '../../shared/time'

export const inputClass =
  'mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-neutral-900 focus:border-neutral-900 focus:outline-none'

export function slotTimes(day: string, time: string, durationMinutes: number | undefined, timeZone: string) {
  if (!isDayKey(day) || !/^\d{2}:\d{2}$/.test(time) || durationMinutes === undefined) return null
  const startsAt = zonedIso(day, time, timeZone)
  const endsAt = new Date(Date.parse(startsAt) + durationMinutes * 60_000).toISOString()
  return { startsAt, endsAt }
}
