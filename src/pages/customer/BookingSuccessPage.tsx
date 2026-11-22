import { Link, Navigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useShopSettings } from '../../shared/settings'
import { BookingSummary } from '../../components/BookingSummary'
import type { BookingSuccessState } from './ConfirmBookingPage'

export function BookingSuccessPage() {
  const { t } = useTranslation()
  const settings = useShopSettings()
  const state = useLocation().state as BookingSuccessState | null

  if (!state) return <Navigate to="/app" replace />
  if (!settings.data) return null

  return (
    <div className="pt-4">
      <div className="mb-6 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-green-100 text-green-700">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className="size-7">
            <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-neutral-900">{t('booking.successTitle')}</h1>
        <p className="mt-1 text-neutral-600">{t('booking.successText')}</p>
      </div>

      <BookingSummary
        serviceName={state.serviceName}
        startsAt={state.startsAt}
        endsAt={state.endsAt}
        priceCents={state.priceCents}
        timeZone={settings.data.timezone}
      />

      <Link
        to="/app/bookings"
        replace
        className="mt-6 block w-full rounded-lg bg-neutral-900 px-4 py-3 text-center font-medium text-white hover:bg-neutral-700"
      >
        {t('booking.seeMyBookings')}
      </Link>
    </div>
  )
}
