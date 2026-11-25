import { useTranslation } from 'react-i18next'
import { customerName, useDayAgenda } from '../../shared/agenda'
import type { Service } from '../../shared/services'
import { dateLocale, formatTime, isDayKey, weekdayOfKey } from '../../shared/time'
import { useWorkingHours } from '../../shared/workingHours'
import { inputClass } from './bookingForm'

type ServiceOption = Pick<Service, 'id' | 'name' | 'duration_minutes' | 'active'>

export function BookingTimeFields({
  services,
  serviceId,
  onServiceChange,
  day,
  onDayChange,
  time,
  onTimeChange,
  endsAt,
  timeZone,
}: {
  services: ServiceOption[]
  serviceId: string
  onServiceChange: (id: string) => void
  day: string
  onDayChange: (day: string) => void
  time: string
  onTimeChange: (time: string) => void
  endsAt: string | null
  timeZone: string
}) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const hours = useWorkingHours().data
  const endTime = endsAt ? formatTime(endsAt, timeZone, locale) : null

  const outsideHours =
    !!hours &&
    !!endTime &&
    isDayKey(day) &&
    !hours.some(
      (row) => row.weekday === weekdayOfKey(day) && row.start_time.slice(0, 5) <= time && endTime <= row.end_time.slice(0, 5),
    )

  return (
    <>
      <div>
        <label htmlFor="booking-service" className="text-sm font-medium text-neutral-700">
          {t('booking.service')}
        </label>
        <select
          id="booking-service"
          value={serviceId}
          onChange={(event) => onServiceChange(event.target.value)}
          className={inputClass}
        >
          {services.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name} · {t('booking.minutes', { count: row.duration_minutes })}
              {row.active ? '' : ` (${t('agenda.inactive')})`}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="booking-day" className="text-sm font-medium text-neutral-700">
            {t('booking.date')}
          </label>
          <input
            id="booking-day"
            type="date"
            required
            value={day}
            onChange={(event) => onDayChange(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="booking-time" className="text-sm font-medium text-neutral-700">
            {t('booking.time')}
          </label>
          <input
            id="booking-time"
            type="time"
            required
            step={300}
            value={time}
            onChange={(event) => onTimeChange(event.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {endTime && <p className="text-sm text-neutral-600">{t('agenda.endsAt', { time: endTime })}</p>}
      {outsideHours && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{t('agenda.outsideHours')}</p>}
    </>
  )
}

export function DayBookings({ day, timeZone, excludeId }: { day: string; timeZone: string; excludeId?: string }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const sameDay = useDayAgenda(day, isDayKey(day) ? timeZone : undefined)
  const others = (sameDay.data ?? []).filter((row) => row.id !== excludeId && row.status === 'booked')

  if (others.length === 0) return null

  return (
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
  )
}
