import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useMyBookings, type BookingWithService } from '../../shared/bookings'
import { displayStatus, splitBookings, type DisplayStatus } from '../../shared/bookingStatus'
import { useShopSettings } from '../../shared/settings'
import { dateLocale, formatDateTime, formatTime } from '../../shared/time'
import { ErrorMessage } from '../../components/ErrorMessage'

const statusStyles: Record<DisplayStatus, string> = {
  upcoming: 'bg-green-100 text-green-800',
  completed: 'bg-neutral-100 text-neutral-700',
  no_show: 'bg-amber-100 text-amber-800',
  cancelled_by_customer: 'bg-neutral-100 text-neutral-700',
  cancelled_by_barber: 'bg-red-100 text-red-800',
}

export function MyBookingsPage() {
  const { t } = useTranslation()
  const bookings = useMyBookings()
  const settings = useShopSettings()
  const error = bookings.error ?? settings.error

  if (error) return <ErrorMessage error={error} />
  if (!bookings.data || !settings.data) {
    return <div className="h-32 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" aria-hidden="true" />
  }

  const timeZone = settings.data.timezone
  const { upcoming, past } = splitBookings(bookings.data)

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">{t('bookings.title')}</h1>

      <section className="mt-6">
        <h2 className="text-sm font-medium text-neutral-500">{t('bookings.upcoming')}</h2>
        {upcoming.length === 0 ? (
          <div className="mt-2 rounded-xl bg-white p-4 text-center ring-1 ring-neutral-200">
            <p className="text-neutral-600">{t('bookings.noUpcoming')}</p>
            <Link
              to="/app/book"
              className="mt-3 inline-block rounded-lg bg-neutral-900 px-4 py-2 font-medium text-white hover:bg-neutral-700"
            >
              {t('customer.book')}
            </Link>
          </div>
        ) : (
          <ul className="mt-2 space-y-3">
            {upcoming.map((booking) => (
              <li key={booking.id}>
                <BookingCard booking={booking} timeZone={timeZone} prominent />
              </li>
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-medium text-neutral-500">{t('bookings.past')}</h2>
          <ul className="mt-2 space-y-2">
            {past.map((booking) => (
              <li key={booking.id}>
                <BookingCard booking={booking} timeZone={timeZone} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

function BookingCard({
  booking,
  timeZone,
  prominent = false,
}: {
  booking: BookingWithService
  timeZone: string
  prominent?: boolean
}) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const status = displayStatus(booking)

  return (
    <article className={`rounded-xl bg-white ring-1 ring-neutral-200 ${prominent ? 'p-4' : 'px-4 py-3'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`font-medium text-neutral-900 first-letter:uppercase ${prominent ? 'text-lg' : ''}`}>
            {formatDateTime(booking.starts_at, prominent ? 'EEEE d MMMM' : 'EEE d MMM yyyy', timeZone, locale)}
          </p>
          <p className="text-neutral-600">
            {formatTime(booking.starts_at, timeZone, locale)} – {formatTime(booking.ends_at, timeZone, locale)}
            {' · '}
            {booking.service?.name ?? t('bookings.unknownService')}
          </p>
        </div>
        <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${statusStyles[status]}`}>
          {t(`bookings.status.${status}`)}
        </span>
      </div>

      {status === 'cancelled_by_barber' && booking.cancel_reason && (
        <p className="mt-2 text-sm text-neutral-600">
          {t('bookings.reason')}: {booking.cancel_reason}
        </p>
      )}
      {prominent && booking.notes && (
        <p className="mt-2 text-sm text-neutral-600">
          {t('bookings.yourNote')}: {booking.notes}
        </p>
      )}
    </article>
  )
}
