import { useMemo } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useActiveServices } from '../../shared/services'
import { useShopSettings } from '../../shared/settings'
import { groupSlotsByDay, useAvailableSlots, type Slot } from '../../shared/slots'
import {
  addDaysToKey,
  dateLocale,
  dayKeysBetween,
  formatDateTime,
  formatDayKey,
  formatTime,
  todayKey,
  type DayKey,
} from '../../shared/time'
import { BookingStepHeader } from '../../components/BookingStepHeader'
import { ErrorMessage } from '../../components/ErrorMessage'

export function ChooseSlotPage() {
  const { t } = useTranslation()
  const { serviceId } = useParams()
  const services = useActiveServices()
  const settings = useShopSettings()

  const service = services.data?.find((item) => item.id === serviceId)
  const error = services.error ?? settings.error

  return (
    <>
      <BookingStepHeader step={2} title={t('booking.chooseSlot')} backTo="/app/book" />

      {error && <ErrorMessage error={error} />}

      {services.data && !service && (
        <div className="rounded-xl bg-white p-4 ring-1 ring-neutral-200">
          <p className="text-neutral-700">{t('errors.SERVICE_UNAVAILABLE')}</p>
          <Link to="/app/book" className="mt-3 inline-block font-medium text-neutral-900 underline">
            {t('booking.chooseService')}
          </Link>
        </div>
      )}

      {service && settings.data && (
        <>
          <p className="-mt-4 mb-6 text-neutral-600">
            {service.name} · {t('booking.minutes', { count: service.duration_minutes })}
          </p>
          <SlotPicker
            serviceId={service.id}
            timeZone={settings.data.timezone}
            windowDays={settings.data.booking_window_days}
          />
        </>
      )}
    </>
  )
}

function SlotPicker({ serviceId, timeZone, windowDays }: { serviceId: string; timeZone: string; windowDays: number }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const from = todayKey(timeZone)
  const to = addDaysToKey(from, windowDays)
  const slots = useAvailableSlots(serviceId, from, to)

  const days = useMemo(() => dayKeysBetween(from, to), [from, to])
  const byDay = useMemo(() => groupSlotsByDay(slots.data ?? [], timeZone), [slots.data, timeZone])

  const firstFreeDay = days.find((day) => byDay.has(day))
  const requestedDay = searchParams.get('day')
  const selectedDay = requestedDay && days.includes(requestedDay) ? requestedDay : firstFreeDay
  const daySlots = selectedDay ? (byDay.get(selectedDay) ?? []) : []

  const selectDay = (day: DayKey) => setSearchParams({ day }, { replace: true })
  const selectSlot = (slot: Slot) =>
    navigate(`/app/book/${serviceId}/confirm?start=${encodeURIComponent(slot.slot_start)}`)

  if (slots.isPending) {
    return <div className="h-40 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" aria-hidden="true" />
  }
  if (slots.isError) return <ErrorMessage error={slots.error} />
  if (!firstFreeDay) {
    return <p className="text-neutral-600">{t('booking.noSlotsInWindow', { count: windowDays })}</p>
  }

  const isMorning = (slot: Slot) => Number(formatDateTime(slot.slot_start, 'H', timeZone, locale)) < 13
  const groups = [
    { label: t('booking.morning'), slots: daySlots.filter(isMorning) },
    { label: t('booking.afternoon'), slots: daySlots.filter((slot) => !isMorning(slot)) },
  ].filter((group) => group.slots.length > 0)

  return (
    <>
      <div className="-mx-4 overflow-x-auto px-4 pb-2" role="group" aria-label={t('booking.day')}>
        <div className="flex gap-2">
          {days.map((day) => {
            const available = byDay.has(day)
            const selected = day === selectedDay
            return (
              <button
                key={day}
                type="button"
                disabled={!available}
                aria-pressed={selected}
                onClick={() => selectDay(day)}
                className={`flex w-16 shrink-0 flex-col items-center rounded-xl py-2 ring-1 ${
                  selected
                    ? 'bg-neutral-900 text-white ring-neutral-900'
                    : 'bg-white text-neutral-900 ring-neutral-200 hover:ring-neutral-400'
                } disabled:bg-transparent disabled:text-neutral-400 disabled:ring-neutral-200 disabled:hover:ring-neutral-200`}
              >
                <span className="text-xs capitalize">{formatDayKey(day, 'EEE', locale)}</span>
                <span className="text-lg font-semibold">{formatDayKey(day, 'd', locale)}</span>
                <span className="text-xs capitalize">{formatDayKey(day, 'MMM', locale)}</span>
              </button>
            )
          })}
        </div>
      </div>

      {selectedDay && (
        <h2 className="mt-6 text-lg font-medium text-neutral-900 first-letter:uppercase">
          {formatDayKey(selectedDay, 'EEEE d MMMM', locale)}
        </h2>
      )}

      {groups.length === 0 && <p className="mt-3 text-neutral-600">{t('booking.noSlotsThatDay')}</p>}

      {groups.map((group) => (
        <section key={group.label} className="mt-4">
          <h3 className="text-sm font-medium text-neutral-500">{group.label}</h3>
          <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5">
            {group.slots.map((slot) => (
              <button
                key={slot.slot_start}
                type="button"
                onClick={() => selectSlot(slot)}
                className="rounded-lg bg-white py-2.5 font-medium text-neutral-900 ring-1 ring-neutral-200 hover:ring-neutral-900"
              >
                {formatTime(slot.slot_start, timeZone, locale)}
              </button>
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
