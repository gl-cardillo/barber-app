import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { addDaysToKey, dateLocale, formatDayKey } from '../../../shared/time'
import { useSaveWorkingHours, useWorkingHours, type HoursRange, type WorkingHours } from '../../../shared/workingHours'
import { BookingStepHeader } from '../../../components/BookingStepHeader'
import { ErrorMessage } from '../../../components/ErrorMessage'
import { LoadingBlock } from '../../../components/LoadingBlock'

// monday first; working_hours.weekday uses 0 = sunday
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0]
const A_MONDAY = '2024-01-01'
const timePattern = /^\d{2}:\d{2}$/

type Range = { key: string; start: string; end: string }
type Week = Record<number, Range[]>

const newRange = (start: string, end: string): Range => ({ key: crypto.randomUUID(), start, end })

function toWeek(rows: WorkingHours[]): Week {
  const week: Week = Object.fromEntries(WEEKDAYS.map((day) => [day, []]))
  for (const row of rows) week[row.weekday].push(newRange(row.start_time.slice(0, 5), row.end_time.slice(0, 5)))
  return week
}

const toRows = (week: Week): HoursRange[] =>
  WEEKDAYS.flatMap((weekday) =>
    [...week[weekday]]
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((range) => ({ weekday, start_time: range.start, end_time: range.end })),
  )

function dayValid(ranges: Range[]) {
  const sorted = [...ranges].sort((a, b) => a.start.localeCompare(b.start))
  return sorted.every(
    (range, index) =>
      timePattern.test(range.start) &&
      timePattern.test(range.end) &&
      range.start < range.end &&
      (index === 0 || sorted[index - 1].end <= range.start),
  )
}

function laterBy(time: string, hours: number) {
  const [h, m] = time.split(':').map(Number)
  const total = Math.min(h * 60 + m + hours * 60, 23 * 60 + 55)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export function WorkingHoursPage() {
  const { t } = useTranslation()
  const hours = useWorkingHours()

  return (
    <>
      <BookingStepHeader title={t('manage.hours')} backTo="/barber/manage" />
      {hours.error ? (
        <ErrorMessage error={hours.error} />
      ) : !hours.data ? (
        <LoadingBlock className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
      ) : (
        <HoursForm initial={hours.data} />
      )}
    </>
  )
}

function HoursForm({ initial }: { initial: WorkingHours[] }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const save = useSaveWorkingHours()
  const [week, setWeek] = useState(() => toWeek(initial))
  const [savedRows, setSavedRows] = useState(() => JSON.stringify(toRows(toWeek(initial))))
  const [justSaved, setJustSaved] = useState(false)

  const rows = toRows(week)
  const dirty = JSON.stringify(rows) !== savedRows
  const valid = WEEKDAYS.every((day) => dayValid(week[day]))

  const update = (day: number, ranges: Range[]) => {
    setWeek((current) => ({ ...current, [day]: ranges }))
    setJustSaved(false)
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (!valid) return
        save.mutate(rows, {
          onSuccess: () => {
            setSavedRows(JSON.stringify(rows))
            setJustSaved(true)
          },
        })
      }}
    >
      <ul className="divide-y divide-neutral-200 rounded-xl bg-white ring-1 ring-neutral-200">
        {WEEKDAYS.map((day) => {
          const ranges = week[day]
          const open = ranges.length > 0
          const name = formatDayKey(addDaysToKey(A_MONDAY, (day + 6) % 7), 'EEEE', locale)

          return (
            <li key={day} className="px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-neutral-900 first-letter:uppercase">{name}</span>
                <label className="flex items-center gap-2 text-sm text-neutral-700">
                  <input
                    type="checkbox"
                    checked={open}
                    onChange={(event) => update(day, event.target.checked ? [newRange('09:00', '19:00')] : [])}
                    className="size-4 accent-neutral-900"
                  />
                  {open ? t('manage.open') : t('manage.closed')}
                </label>
              </div>

              {open && (
                <div className="mt-3 space-y-2">
                  {ranges.map((range, index) => (
                    <div key={range.key} className="flex items-center gap-2">
                      <input
                        type="time"
                        step={300}
                        required
                        aria-label={`${name} ${index + 1}: ${t('timeOff.from')}`}
                        aria-invalid={!dayValid(ranges)}
                        aria-describedby={dayValid(ranges) ? undefined : `hours-${day}-error`}
                        value={range.start}
                        onChange={(event) =>
                          update(day, ranges.map((row) => (row.key === range.key ? { ...row, start: event.target.value } : row)))
                        }
                        className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-neutral-900 focus:border-neutral-900 focus:outline-none"
                      />
                      <span className="text-neutral-600">–</span>
                      <input
                        type="time"
                        step={300}
                        required
                        aria-label={`${name} ${index + 1}: ${t('timeOff.to')}`}
                        aria-invalid={!dayValid(ranges)}
                        aria-describedby={dayValid(ranges) ? undefined : `hours-${day}-error`}
                        value={range.end}
                        onChange={(event) =>
                          update(day, ranges.map((row) => (row.key === range.key ? { ...row, end: event.target.value } : row)))
                        }
                        className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-neutral-900 focus:border-neutral-900 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => update(day, ranges.filter((row) => row.key !== range.key))}
                        aria-label={t('manage.removeRange', { from: range.start, to: range.end })}
                        className="shrink-0 rounded-md p-2 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                      >
                        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="size-4">
                          <path d="M5 5l10 10M15 5 5 15" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  ))}
                  {!dayValid(ranges) && <p id={`hours-${day}-error`} className="text-sm text-red-700">{t('manage.rangeInvalid')}</p>}
                  <button
                    type="button"
                    onClick={() => {
                      const last = [...ranges].sort((a, b) => a.start.localeCompare(b.start)).at(-1)
                      const start = last && timePattern.test(last.end) ? laterBy(last.end, 1) : '09:00'
                      update(day, [...ranges, newRange(start, laterBy(start, 3))])
                    }}
                    className="text-sm font-medium text-neutral-700 underline underline-offset-2 hover:text-neutral-900"
                  >
                    {t('manage.addRange')}
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <p className="px-1 text-sm text-neutral-600">{t('manage.hoursHint')}</p>

      {justSaved && !dirty && (
        <p role="status" className="rounded-lg bg-green-100 px-4 py-3 text-sm font-medium text-green-800">
          {t('manage.hoursSaved')}
        </p>
      )}
      {save.isError && <ErrorMessage error={save.error} />}

      <button
        type="submit"
        disabled={!valid || !dirty || save.isPending}
        className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
      >
        {save.isPending ? t('onboarding.saving') : t('manage.save')}
      </button>
    </form>
  )
}
