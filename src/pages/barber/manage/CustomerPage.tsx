import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useCustomerBookings, type AgendaBooking } from '../../../shared/agenda'
import { displayStatus } from '../../../shared/bookingStatus'
import { useCustomer, useCustomerStats } from '../../../shared/customers'
import { useShopSettings } from '../../../shared/settings'
import { dateLocale, formatDateTime } from '../../../shared/time'
import { useNow } from '../../../shared/useNow'
import { BookingStepHeader } from '../../../components/BookingStepHeader'
import { ContactCard } from '../../../components/ContactCard'
import { ErrorMessage } from '../../../components/ErrorMessage'
import { statusStyles } from '../../../components/statusStyles'

const listPath = '/barber/manage/customers'

export function CustomerPage() {
  const { t } = useTranslation()
  const { customerId } = useParams()
  const customer = useCustomer(customerId)
  const stats = useCustomerStats().data?.find((row) => row.id === customerId)
  const bookings = useCustomerBookings(customerId)
  const timeZone = useShopSettings().data?.timezone
  const error = customer.error ?? bookings.error

  if (error) return <ErrorMessage error={error} />
  if (customer.isPending || !timeZone) {
    return <div className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" aria-hidden="true" />
  }
  if (!customer.data) return <BookingStepHeader title={t('customers.notFound')} backTo={listPath} />

  const facts = stats && [
    { label: t('customers.statVisits'), value: stats.visits },
    { label: t('customers.statNoShows'), value: stats.no_shows, alert: stats.no_shows > 0 },
    { label: t('customers.statCancellations'), value: stats.cancellations },
  ]

  return (
    <>
      <BookingStepHeader title={customer.data.full_name?.trim() || t('agenda.unnamed')} backTo={listPath} />

      <div className="space-y-4">
        <Link
          to={`/barber/bookings/new?customer=${customer.data.id}`}
          className="block rounded-lg bg-neutral-900 px-4 py-3 text-center font-medium text-white hover:bg-neutral-700"
        >
          {t('agenda.add')}
        </Link>

        <ContactCard phone={customer.data.phone} email={customer.data.email} />

        {facts && (
          <dl className="grid grid-cols-3 gap-2">
            {facts.map((fact) => (
              <div key={fact.label} className="rounded-xl bg-white p-3 text-center ring-1 ring-neutral-200">
                <dt className="text-xs font-medium text-neutral-500">{fact.label}</dt>
                <dd className={`mt-1 text-xl font-semibold tabular-nums ${fact.alert ? 'text-red-700' : 'text-neutral-900'}`}>
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <section>
          <h2 className="px-1 text-sm font-medium text-neutral-500">{t('customers.history')}</h2>
          {!bookings.data ? (
            <div className="mt-2 h-24 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" aria-hidden="true" />
          ) : bookings.data.length === 0 ? (
            <p className="mt-2 rounded-xl bg-white p-6 text-center text-neutral-600 ring-1 ring-neutral-200">
              {t('customers.noHistory')}
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-neutral-200 rounded-xl bg-white ring-1 ring-neutral-200">
              {bookings.data.map((booking) => (
                <li key={booking.id}>
                  <HistoryRow booking={booking} timeZone={timeZone} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

function HistoryRow({ booking, timeZone }: { booking: AgendaBooking; timeZone: string }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const status = displayStatus(booking, useNow())

  return (
    <Link to={`/barber/bookings/${booking.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-neutral-50">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-neutral-900 first-letter:uppercase">
          {formatDateTime(booking.starts_at, 'EEE d MMM yyyy, HH:mm', timeZone, locale)}
        </p>
        <p className="truncate text-sm text-neutral-600">{booking.service?.name ?? t('bookings.unknownService')}</p>
      </div>
      <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${statusStyles[status]}`}>
        {t(`agenda.status.${status}`)}
      </span>
    </Link>
  )
}
