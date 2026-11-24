import { format, type Locale } from 'date-fns'
import { it } from 'date-fns/locale/it'
import { enUS } from 'date-fns/locale/en-US'
import { TZDate, tz } from '@date-fns/tz'

export const dateLocales: Record<string, Locale> = { it, en: enUS }

export const dateLocale = (language: string | undefined) => dateLocales[language ?? ''] ?? it

export type DayKey = string

export const dayKeyOf = (iso: string | Date, timeZone: string): DayKey =>
  format(new Date(iso), 'yyyy-MM-dd', { in: tz(timeZone) })

export const todayKey = (timeZone: string): DayKey => dayKeyOf(new Date(), timeZone)

export function addDaysToKey(key: DayKey, days: number): DayKey {
  const date = new Date(`${key}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export const isDayKey = (value: string | null): value is DayKey =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T12:00:00Z`))

export function dayStartIso(key: DayKey, timeZone: string): string {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(new TZDate(year, month - 1, day, timeZone).getTime()).toISOString()
}

export function zonedIso(key: DayKey, time: string, timeZone: string): string {
  const [year, month, day] = key.split('-').map(Number)
  const [hours, minutes] = time.split(':').map(Number)
  return new Date(new TZDate(year, month - 1, day, hours, minutes, timeZone).getTime()).toISOString()
}

// 0 = sunday, matching working_hours.weekday
export const weekdayOfKey = (key: DayKey) => new Date(`${key}T12:00:00Z`).getUTCDay()

export const startOfWeekKey = (key: DayKey) => addDaysToKey(key, -((weekdayOfKey(key) + 6) % 7))

export function dayKeysBetween(from: DayKey, to: DayKey): DayKey[] {
  const keys: DayKey[] = []
  for (let key = from; key <= to; key = addDaysToKey(key, 1)) keys.push(key)
  return keys
}

export const formatTime = (iso: string, timeZone: string, locale: Locale) =>
  format(new Date(iso), 'HH:mm', { in: tz(timeZone), locale })

export const formatDayKey = (key: DayKey, pattern: string, locale: Locale) =>
  format(new Date(`${key}T12:00:00Z`), pattern, { in: tz('UTC'), locale })

export const formatDateTime = (iso: string, pattern: string, timeZone: string, locale: Locale) =>
  format(new Date(iso), pattern, { in: tz(timeZone), locale })
