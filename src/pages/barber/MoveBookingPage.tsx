import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { customerName, useAgendaBooking, useBarberMoveBooking, useDayAgenda, type AgendaBooking } from '../../shared/agenda'
import { useAllServices } from '../../shared/services'
import { useShopSettings } from '../../shared/settings'
import { dateLocale, dayKeyOf, formatTime, isDayKey, weekdayOfKey, zonedIso } from '../../shared/time'
import { useWorkingHours } from '../../shared/workingHours'
import { BookingStepHeader } from '../../components/BookingStepHeader'
import { ErrorMessage } from '../../components/ErrorMessage'

const inputClass =
  'mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-neutral-900 focus:border-neutral-900 focus:outline-none'

export function MoveBookingPage() {
  const { t } = useTranslation()
  const { bookingId } = useParams()
  const booking = useAgendaBooking(bookingId)
  const settings = useShopSettings()
  const error = booking.error ?? settings.error
  const backTo = `/barber/bookings/${bookingId}`

  if (error) return <ErrorMessage error={error} />
  if (booking.isPending || !settings.data) {
    return <div className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" aria-hidden="true" />
  }
  if (!booking.data) return <BookingStepHeader title={t('errors.BOOKING_NOT_FOUND')} backTo="/barber" />
  if (booking.data.status !== 'booked') {
    return (
      <>
        <BookingStepHeader title={t('agenda.moveTitle')} backTo={backTo} />
        <p className="text-neutral-600">{t('errors.BOOKING_NOT_ACTIVE')}</p>
      </>
    )
  }

  return <MoveForm booking={booking.data} timeZone={settings.data.timezone} backTo={backTo} />
}

function MoveForm({ booking, timeZone, backTo }: { booking: AgendaBooking; timeZone: string; backTo: string }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const navigate = useNavigate()
  const services = useAllServices()
  const hours = useWorkingHours().data
  const moveBooking = useBarberMoveBooking()

  const [serviceId, setServiceId] = useState(booking.service_id)
  const [day, setDay] = useState(dayKeyOf(booking.starts_at, timeZone))
  const [time, setTime] = useState(formatTime(booking.starts_at, timeZone, locale))
  const sameDay = useDayAgenda(day, isDayKey(day) ? timeZone : undefined)

  const service = services.data?.find((row) => row.id === serviceId) ?? booking.service
  const valid = isDayKey(day) && /^\d{2}:\d{2}$/.test(time) && !!service
  const startsAt = valid ? zonedIso(day, time, timeZone) : null
  const endsAt = startsAt && service ? new Date(Date.parse(startsAt) + service.duration_minutes * 60_000).toISOString() : null
  const endTime = endsAt ? formatTime(endsAt, timeZone, locale) : null

  const outsideHours =
    !!hours &&
    !!endTime &&
    isDayKey(day) &&
    !hours.some(
      (row) => row.weekday === weekdayOfKey(day) && row.start_time.slice(0, 5) <= time && endTime <= row.end_time.slice(0, 5),
    )
  const others = (sameDay.data ?? []).filter((row) => row.id !== booking.id && row.status === 'booked')

  return (
    <>
      <BookingStepHeader title={t('agenda.moveTitle')} backTo={backTo} />

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!startsAt) return
          moveBooking.mutate(
            {
              bookingId: booking.id,
              startsAt,
              serviceId: serviceId !== booking.service_id ? serviceId : undefined,
            },
            { onSuccess: () => navigate(backTo, { replace: true, state: { moved: true } }) },
          )
        }}
      >
        <div className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
          <p className="font-medium text-neutral-900">{customerName(booking) ?? t('agenda.unnamed')}</p>

          <div>
            <label htmlFor="move-service" className="text-sm font-medium text-neutral-700">
              {t('booking.service')}
            </label>
            <select
              id="move-service"
              value={serviceId}
              onChange={(event) => setServiceId(event.target.value)}
              className={inputClass}
            >
              {(services.data ?? []).map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name} · {t('booking.minutes', { count: row.duration_minutes })}
                  {row.active ? '' : ` (${t('agenda.inactive')})`}
                </option>
              ))}
              {!services.data && booking.service && <option value={booking.service_id}>{booking.service.name}</option>}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="move-day" className="text-sm font-medium text-neutral-700">
                {t('booking.date')}
              </label>
              <input
                id="move-day"
                type="date"
                required
                value={day}
                onChange={(event) => setDay(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="move-time" className="text-sm font-medium text-neutral-700">
                {t('booking.time')}
              </label>
              <input
                id="move-time"
                type="time"
                required
                step={300}
                value={time}
                onChange={(event) => setTime(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {endTime && <p className="text-sm text-neutral-600">{t('agenda.endsAt', { time: endTime })}</p>}
          {outsideHours && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{t('agenda.outsideHours')}</p>
          )}
        </div>

        {others.length > 0 && (
          <section className="px-1">
            <h2 className="text-sm font-medium text-neutral-500">{t('agenda.alreadyBooked')}</h2>
            <ul className="mt-1 space-y-0.5 text-sm text-neutral-700 tabular-nums">
              {others.map((row) => (
                <li key={row.id}>
                  {formatTime(row.starts_at, timeZone, locale)}–{formatTime(row.ends_at, timeZone, locale)}{' '}
                  {customerName(row) ?? t('agenda.unnamed')}
                </li>
              ))}
            </ul>
          </section>
        )}

        {moveBooking.isError && <ErrorMessage error={moveBooking.error} />}

        <button
          type="submit"
          disabled={!valid || moveBooking.isPending}
          className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
        >
          {moveBooking.isPending ? t('booking.confirming') : t('agenda.moveConfirm')}
        </button>
      </form>
    </>
  )
}
