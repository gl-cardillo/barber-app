import { useTranslation } from 'react-i18next'
import { useWeekCounts } from '../shared/agenda'
import { useWorkingHours } from '../shared/workingHours'
import { addDaysToKey, dateLocale, dayKeysBetween, formatDayKey, startOfWeekKey, weekdayOfKey, type DayKey } from '../shared/time'

type Props = {
  day: DayKey
  today: DayKey
  timeZone: string
  onSelect: (day: DayKey) => void
}

export function WeekStrip({ day, today, timeZone, onSelect }: Props) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const weekStart = startOfWeekKey(day)
  const days = dayKeysBetween(weekStart, addDaysToKey(weekStart, 6))
  const counts = useWeekCounts(weekStart, timeZone).data
  const hours = useWorkingHours().data
  const openWeekdays = hours && new Set(hours.map((row) => row.weekday))

  return (
    <div className="grid grid-cols-7 gap-1.5" role="group" aria-label={t('agenda.week')}>
      {days.map((key) => {
        const selected = key === day
        const count = counts?.get(key) ?? 0
        const closed = !!openWeekdays && !openWeekdays.has(weekdayOfKey(key))
        const label = counts
          ? closed && count === 0
            ? t('agenda.closed')
            : t('agenda.count', { count })
          : undefined

        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            aria-label={`${formatDayKey(key, 'EEEE d MMMM', locale)}${label ? `, ${label}` : ''}`}
            onClick={() => onSelect(key)}
            className={`flex flex-col items-center rounded-xl py-2 ring-1 ${
              selected
                ? 'bg-neutral-900 text-white ring-neutral-900'
                : closed
                  ? 'bg-transparent text-neutral-400 ring-neutral-200 hover:ring-neutral-400'
                  : 'bg-white text-neutral-900 ring-neutral-200 hover:ring-neutral-400'
            }`}
          >
            <span className="text-xs capitalize">{formatDayKey(key, 'EEEEEE', locale)}</span>
            <span className={`text-lg font-semibold ${key === today && !selected ? 'underline underline-offset-4' : ''}`}>
              {formatDayKey(key, 'd', locale)}
            </span>
            <span
              className={`mt-0.5 min-w-5 rounded-full px-1.5 text-xs font-medium tabular-nums ${
                count === 0 ? 'invisible' : selected ? 'bg-white text-neutral-900' : 'bg-neutral-200 text-neutral-800'
              }`}
              aria-hidden="true"
            >
              {count}
            </span>
          </button>
        )
      })}
    </div>
  )
}
