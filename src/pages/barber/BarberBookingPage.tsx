import type { ReactNode } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { customerName, customerPhone, useAgendaBooking, type AgendaBooking } from '../../shared/agenda'
import { displayStatus } from '../../shared/bookingStatus'
import { formatPrice } from '../../shared/money'
import { whatsAppUrl } from '../../shared/phone'
import { useShopSettings } from '../../shared/settings'
import { dateLocale, dayKeyOf, formatDateTime, formatTime } from '../../shared/time'
import { useNow } from '../../shared/useNow'
import { BookingStepHeader } from '../../components/BookingStepHeader'
import { ErrorMessage } from '../../components/ErrorMessage'
import { statusStyles } from '../../components/statusStyles'
import { BarberBookingActions } from './BarberBookingActions'

export function BarberBookingPage() {
  const { t } = useTranslation()
  const { bookingId } = useParams()
  const booking = useAgendaBooking(bookingId)
  const settings = useShopSettings()
  const error = booking.error ?? settings.error

  if (error) return <ErrorMessage error={error} />
  if (booking.isPending || !settings.data) {
    return <div className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" aria-hidden="true" />
  }
  if (!booking.data) return <BookingStepHeader title={t('errors.BOOKING_NOT_FOUND')} backTo="/barber" />

  return <BookingDetails booking={booking.data} timeZone={settings.data.timezone} />
}

function BookingDetails({ booking, timeZone }: { booking: AgendaBooking; timeZone: string }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const now = useNow()
  const status = displayStatus(booking, now)
  const inProgress = status === 'upcoming' && Date.parse(booking.starts_at) <= now
  const phone = customerPhone(booking)
  const email = booking.customer?.email
  const notice = (useLocation().state as { notice?: 'moved' | 'created' } | null)?.notice
  const showNotice = !!notice && booking.status === 'booked'

  return (
    <>
      <BookingStepHeader
        title={customerName(booking) ?? t('agenda.unnamed')}
        backTo={`/barber?day=${dayKeyOf(booking.starts_at, timeZone)}`}
      />

      <div className="-mt-3 mb-6 flex flex-wrap items-center gap-2">
        <span
          className={`rounded-md px-2 py-0.5 text-xs font-medium ${inProgress ? 'bg-neutral-900 text-white' : statusStyles[status]}`}
        >
          {inProgress ? t('agenda.inProgress') : t(`agenda.status.${status}`)}
        </span>
        {!booking.customer_id && <span className="text-sm text-neutral-500">{t('agenda.walkIn')}</span>}
      </div>

      {showNotice && (
        <p role="status" className="mb-4 rounded-lg bg-green-100 px-4 py-3 text-sm font-medium text-green-800">
          {notice === 'moved' ? t('bookings.moved') : t('agenda.created')}
        </p>
      )}

      <div className="space-y-4">
        <BarberBookingActions booking={booking} now={now} />

        <section className="rounded-xl bg-white p-4 ring-1 ring-neutral-200">
          <h2 className="text-sm font-medium text-neutral-500">{t('agenda.contact')}</h2>
          {phone ? (
            <>
              <p className="mt-1 text-lg font-medium text-neutral-900 tabular-nums">{phone}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <a
                  href={`tel:${phone}`}
                  className="rounded-lg bg-neutral-900 px-4 py-2.5 text-center font-medium text-white hover:bg-neutral-700"
                >
                  {t('agenda.call')}
                </a>
                <a
                  href={whatsAppUrl(phone)}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-neutral-300 px-4 py-2.5 text-center font-medium text-neutral-900 hover:bg-neutral-50"
                >
                  {t('agenda.whatsApp')}
                </a>
              </div>
            </>
          ) : (
            <p className="mt-1 text-neutral-600">{t('agenda.noPhone')}</p>
          )}
          {email && (
            <a href={`mailto:${email}`} className="mt-3 block truncate text-sm text-neutral-600 underline underline-offset-2">
              {email}
            </a>
          )}
        </section>

        <section className="rounded-xl bg-white p-4 ring-1 ring-neutral-200">
          <h2 className="text-sm font-medium text-neutral-500">{t('agenda.appointment')}</h2>
          <dl className="mt-2 divide-y divide-neutral-100">
            <Row label={t('booking.date')}>
              <span className="first-letter:uppercase">
                {formatDateTime(booking.starts_at, 'EEEE d MMMM yyyy', timeZone, locale)}
              </span>
            </Row>
            <Row label={t('booking.time')}>
              {formatTime(booking.starts_at, timeZone, locale)} – {formatTime(booking.ends_at, timeZone, locale)}
            </Row>
            <Row label={t('booking.service')}>
              {booking.service
                ? `${booking.service.name} · ${t('booking.minutes', { count: booking.service.duration_minutes })}`
                : t('bookings.unknownService')}
            </Row>
            {booking.service?.price_cents != null && (
              <Row label={t('booking.price')}>{formatPrice(booking.service.price_cents, i18n.resolvedLanguage)}</Row>
            )}
            {booking.notes && <Row label={t('agenda.note')}>{booking.notes}</Row>}
          </dl>
        </section>

        <section className="space-y-1 px-1 text-sm text-neutral-500">
          <p>
            {t('agenda.bookedOn', {
              when: formatDateTime(booking.created_at, 'd MMM yyyy, HH:mm', timeZone, locale),
            })}
          </p>
          {booking.status === 'cancelled' && booking.cancelled_at && (
            <p>
              {t('agenda.cancelledOn', {
                when: formatDateTime(booking.cancelled_at, 'd MMM yyyy, HH:mm', timeZone, locale),
              })}
            </p>
          )}
          {booking.cancel_reason && (
            <p>
              {t('bookings.reason')}: {booking.cancel_reason}
            </p>
          )}
        </section>
      </div>
    </>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="shrink-0 text-neutral-500">{label}</dt>
      <dd className="min-w-0 text-right font-medium break-words text-neutral-900">{children}</dd>
    </div>
  )
}
