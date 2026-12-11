import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { customerName, splitAgenda, useDayAgenda, type AgendaBooking } from '../../shared/agenda'
import { displayStatus } from '../../shared/bookingStatus'
import { useShopSettings } from '../../shared/settings'
import { useDayTimeOff, type TimeOff } from '../../shared/timeOff'
import { useNow } from '../../shared/useNow'
import { addDaysToKey, dateLocale, formatDayKey, formatTime, isDayKey, todayKey, type DayKey } from '../../shared/time'
import { ChevronIcon } from '../../components/ChevronIcon'
import { ErrorMessage } from '../../components/ErrorMessage'
import { statusStyles } from '../../components/statusStyles'
import { WeekStrip } from '../../components/WeekStrip'
import { TimeOffRow } from './TimeOffRow'
import { LoadingBlock } from '../../components/LoadingBlock'

export function BarberHomePage() {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const settings = useShopSettings()
  const timeZone = settings.data?.timezone
  const [searchParams, setSearchParams] = useSearchParams()

  const today = timeZone ? todayKey(timeZone) : ''
  const requested = searchParams.get('day')
  const day = isDayKey(requested) ? requested : today
  const agenda = useDayAgenda(day, timeZone)
  const timeOff = useDayTimeOff(day, timeZone)

  const goTo = (next: DayKey) =>
    setSearchParams(
      (params) => {
        if (next === today) params.delete('day')
        else params.set('day', next)
        return params
      },
      { replace: true },
    )

  if (settings.error) return <ErrorMessage error={settings.error} />
  if (!timeZone) return <AgendaSkeleton />

  const navButton = 'rounded-lg p-2 text-neutral-700 ring-1 ring-neutral-200 bg-white hover:ring-neutral-400'

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-neutral-600">{t('agenda.title')}</p>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 first-letter:uppercase">
            {formatDayKey(day, 'EEEE d MMMM', locale)}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {day !== today && (
            <button
              type="button"
              onClick={() => goTo(today)}
              className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-neutral-900 ring-1 ring-neutral-200 hover:ring-neutral-400"
            >
              {t('agenda.today')}
            </button>
          )}
          <button type="button" onClick={() => goTo(addDaysToKey(day, -7))} className={navButton} aria-label={t('agenda.previousWeek')}>
            <ChevronIcon direction="left" className="size-5" />
          </button>
          <button type="button" onClick={() => goTo(addDaysToKey(day, 7))} className={navButton} aria-label={t('agenda.nextWeek')}>
            <ChevronIcon className="size-5" />
          </button>
        </div>
      </div>

      <div className="mt-4">
        <WeekStrip day={day} today={today} timeZone={timeZone} onSelect={goTo} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Link
          to={`/barber/bookings/new?day=${day}`}
          className="rounded-lg bg-neutral-900 px-4 py-3 text-center font-medium text-white hover:bg-neutral-700"
        >
          {t('agenda.add')}
        </Link>
        <Link
          to={`/barber/time-off/new?day=${day}`}
          className="rounded-lg bg-white px-4 py-3 text-center font-medium text-neutral-900 ring-1 ring-neutral-200 hover:ring-neutral-400"
        >
          {t('timeOff.add')}
        </Link>
      </div>

      <div className="mt-6">
        {agenda.isError || timeOff.isError ? (
          <ErrorMessage error={agenda.error ?? timeOff.error} />
        ) : !agenda.data || !timeOff.data ? (
          <AgendaSkeleton />
        ) : (
          <DayList day={day} bookings={agenda.data} blocks={timeOff.data} timeZone={timeZone} />
        )}
      </div>
    </>
  )
}

function DayList({
  day,
  bookings,
  blocks,
  timeZone,
}: {
  day: DayKey
  bookings: AgendaBooking[]
  blocks: TimeOff[]
  timeZone: string
}) {
  const { t } = useTranslation()
  const now = useNow()
  const { active, cancelled } = splitAgenda(bookings)
  const items = [
    ...active.map((booking) => ({ kind: 'booking' as const, startsAt: booking.starts_at, booking })),
    ...blocks.map((block) => ({ kind: 'block' as const, startsAt: block.starts_at, block })),
  ].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))

  return (
    <>
      <p className="text-sm text-neutral-600">{t('agenda.count', { count: active.length })}</p>

      {items.length === 0 ? (
        <p className="mt-3 rounded-xl bg-white p-6 text-center text-neutral-600 ring-1 ring-neutral-200">
          {t('agenda.empty')}
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((item) =>
            item.kind === 'booking' ? (
              <li key={item.booking.id}>
                <AgendaRow booking={item.booking} timeZone={timeZone} now={now} />
              </li>
            ) : (
              <li key={item.block.id}>
                <TimeOffRow block={item.block} day={day} timeZone={timeZone} />
              </li>
            ),
          )}
        </ul>
      )}

      {cancelled.length > 0 && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-medium text-neutral-600">
            {t('agenda.cancelled', { count: cancelled.length })}
          </summary>
          <ul className="mt-2 space-y-2 opacity-70">
            {cancelled.map((booking) => (
              <li key={booking.id}>
                <AgendaRow booking={booking} timeZone={timeZone} now={now} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

function AgendaRow({ booking, timeZone, now }: { booking: AgendaBooking; timeZone: string; now: number }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const status = displayStatus(booking, now)
  const inProgress = status === 'upcoming' && Date.parse(booking.starts_at) <= now
  const badge = (className: string) => (
    <span
      className={`h-fit shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${className} ${
        inProgress ? 'bg-neutral-900 text-white' : statusStyles[status]
      }`}
    >
      {inProgress ? t('agenda.inProgress') : t(`agenda.status.${status}`)}
    </span>
  )

  return (
    <Link
      to={`/barber/bookings/${booking.id}`}
      className={`flex gap-4 rounded-xl bg-white px-4 py-3 ${
        inProgress ? 'ring-2 ring-neutral-900' : 'ring-1 ring-neutral-200 hover:ring-neutral-400'
      }`}
    >
      <div className="w-14 shrink-0 tabular-nums">
        <p className="font-semibold text-neutral-900">{formatTime(booking.starts_at, timeZone, locale)}</p>
        <p className="text-sm text-neutral-600">{formatTime(booking.ends_at, timeZone, locale)}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-neutral-900">{customerName(booking) ?? t('agenda.unnamed')}</p>
        <p className="truncate text-sm text-neutral-600">
          {booking.service?.name ?? t('bookings.unknownService')}
          {!booking.customer_id && ` · ${t('agenda.walkIn')}`}
        </p>
        {booking.notes && <p className="mt-1 text-sm text-neutral-600 italic">“{booking.notes}”</p>}
        {badge('mt-1.5 inline-block sm:hidden')}
      </div>
      {badge('hidden sm:block')}
    </Link>
  )
}

function AgendaSkeleton() {
  return <LoadingBlock className="h-40 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
}
