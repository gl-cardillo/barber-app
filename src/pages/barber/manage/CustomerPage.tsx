import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useCustomerBookings, type AgendaBooking } from '../../../shared/agenda'
import { displayStatus } from '../../../shared/bookingStatus'
import { useCustomer, useCustomerStats, useSetCustomerBlocked, type CustomerDetail } from '../../../shared/customers'
import { useShopSettings } from '../../../shared/settings'
import { dateLocale, formatDateTime } from '../../../shared/time'
import { useNow } from '../../../shared/useNow'
import { BookingStepHeader } from '../../../components/BookingStepHeader'
import { ContactCard } from '../../../components/ContactCard'
import { ErrorMessage } from '../../../components/ErrorMessage'
import { useConfirm } from '../../../components/useConfirm'
import { statusStyles } from '../../../components/statusStyles'
import { LoadingBlock } from '../../../components/LoadingBlock'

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
    return <LoadingBlock className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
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
                <dt className="text-xs font-medium text-neutral-600">{fact.label}</dt>
                <dd className={`mt-1 text-xl font-semibold tabular-nums ${fact.alert ? 'text-red-700' : 'text-neutral-900'}`}>
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <BlockSection customer={customer.data} timeZone={timeZone} />

        <section>
          <h2 className="px-1 text-sm font-medium text-neutral-600">{t('customers.history')}</h2>
          {!bookings.data ? (
            <LoadingBlock className="mt-2 h-24 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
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

function BlockSection({ customer, timeZone }: { customer: CustomerDetail; timeZone: string }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const setBlocked = useSetCustomerBlocked()
  const { confirming, open, close, triggerRef, firstRef, titleId } = useConfirm()
  const blocked = !!customer.blocked_at

  const toggle = (next: boolean) =>
    setBlocked.mutate({ customerId: customer.id, blocked: next }, { onSuccess: close })

  return (
    <section
      className={`rounded-xl p-4 ring-1 ${blocked ? 'bg-red-50 ring-red-200' : 'bg-white ring-neutral-200'}`}
    >
      <h2 className="text-sm font-medium text-neutral-600">{t('customers.onlineBooking')}</h2>
      {blocked && customer.blocked_at ? (
        <>
          <p className="mt-1 font-medium text-red-800">
            {t('customers.blockedSince', { when: formatDateTime(customer.blocked_at, 'd MMM yyyy', timeZone, locale) })}
          </p>
          <p className="mt-1 text-sm text-neutral-700">{t('customers.blockedText')}</p>
          <button
            type="button"
            onClick={() => toggle(false)}
            disabled={setBlocked.isPending}
            className="mt-3 rounded-lg bg-white px-3 py-2 text-sm font-medium text-neutral-900 ring-1 ring-neutral-300 hover:ring-neutral-500 disabled:opacity-60"
          >
            {t('customers.unblock')}
          </button>
        </>
      ) : confirming ? (
        <>
          <p id={titleId} className="mt-1 text-sm text-neutral-700">{t('customers.blockConfirm')}</p>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              ref={firstRef}
              aria-describedby={titleId}
              onClick={close}
              className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 ring-1 ring-neutral-200 hover:ring-neutral-400"
            >
              {t('bookings.keep')}
            </button>
            <button
              type="button"
              onClick={() => toggle(true)}
              disabled={setBlocked.isPending}
              className="rounded-lg bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
            >
              {t('customers.blockYes')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-neutral-700">{t('customers.allowedText')}</p>
          <button
            type="button"
            ref={triggerRef}
            onClick={open}
            className="mt-3 text-sm font-medium text-red-700 underline underline-offset-2 hover:text-red-900"
          >
            {t('customers.block')}
          </button>
        </>
      )}
      {setBlocked.isError && <ErrorMessage error={setBlocked.error} className="mt-2" />}
    </section>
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
