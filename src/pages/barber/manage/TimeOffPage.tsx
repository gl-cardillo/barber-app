import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { Locale } from 'date-fns'
import { useShopSettings } from '../../../shared/settings'
import { useUpcomingTimeOff, type TimeOff } from '../../../shared/timeOff'
import { addDaysToKey, dateLocale, dayKeyOf, dayStartIso, formatDateTime, formatDayKey, formatTime } from '../../../shared/time'
import { BookingStepHeader } from '../../../components/BookingStepHeader'
import { ErrorMessage } from '../../../components/ErrorMessage'
import { TimeOffCard } from '../TimeOffRow'
import { LoadingBlock } from '../../../components/LoadingBlock'

export function TimeOffPage() {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const settings = useShopSettings()
  const blocks = useUpcomingTimeOff()
  const timeZone = settings.data?.timezone
  const error = settings.error ?? blocks.error

  return (
    <>
      <BookingStepHeader title={t('manage.timeOff')} backTo="/barber/manage" />

      <Link
        to="/barber/time-off/new?from=manage"
        className="block rounded-lg bg-neutral-900 px-4 py-3 text-center font-medium text-white hover:bg-neutral-700"
      >
        {t('manage.addTimeOff')}
      </Link>

      <div className="mt-6">
        {error ? (
          <ErrorMessage error={error} />
        ) : !blocks.data || !timeZone ? (
          <LoadingBlock className="h-40 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
        ) : blocks.data.length === 0 ? (
          <p className="rounded-xl bg-white p-6 text-center text-neutral-600 ring-1 ring-neutral-200">
            {t('manage.noTimeOff')}
          </p>
        ) : (
          <ul className="space-y-2">
            {blocks.data.map((block) => (
              <li key={block.id}>
                <TimeOffCard block={block} title={<BlockWhen block={block} timeZone={timeZone} locale={locale} />} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

function BlockWhen({ block, timeZone, locale }: { block: TimeOff; timeZone: string; locale: Locale }) {
  const { t } = useTranslation()
  const first = dayKeyOf(block.starts_at, timeZone)
  const endDay = dayKeyOf(block.ends_at, timeZone)
  const wholeDays = Date.parse(block.starts_at) === Date.parse(dayStartIso(first, timeZone))
  const endsAtMidnight = Date.parse(block.ends_at) === Date.parse(dayStartIso(endDay, timeZone))

  if (wholeDays && endsAtMidnight) {
    const last = addDaysToKey(endDay, -1)
    if (last === first) return <>{`${formatDayKey(first, 'EEE d MMM', locale)} · ${t('timeOff.allDay')}`}</>
    return <>{`${formatDayKey(first, 'EEE d MMM', locale)} – ${formatDayKey(last, 'EEE d MMM', locale)}`}</>
  }
  if (first === endDay) {
    return (
      <>{`${formatDayKey(first, 'EEE d MMM', locale)}, ${formatTime(block.starts_at, timeZone, locale)}–${formatTime(block.ends_at, timeZone, locale)}`}</>
    )
  }
  return (
    <>{`${formatDateTime(block.starts_at, 'd MMM HH:mm', timeZone, locale)} – ${formatDateTime(block.ends_at, 'd MMM HH:mm', timeZone, locale)}`}</>
  )
}
