import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useMyBookings, useRescheduleBooking } from '../../shared/bookings'
import { canCustomerChange } from '../../shared/bookingStatus'
import { useProfile } from '../../shared/profile'
import { useShopSettings } from '../../shared/settings'
import { BlockedNotice } from '../../components/BlockedNotice'
import type { Slot } from '../../shared/slots'
import { dateLocale, formatDateTime, formatTime } from '../../shared/time'
import { BookingStepHeader } from '../../components/BookingStepHeader'
import { ErrorMessage } from '../../components/ErrorMessage'
import { SlotPicker } from '../../components/SlotPicker'

export function RescheduleBookingPage() {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const navigate = useNavigate()
  const { bookingId } = useParams()
  const bookings = useMyBookings()
  const settings = useShopSettings()
  const reschedule = useRescheduleBooking()
  const [selected, setSelected] = useState<Slot | null>(null)
  const blocked = !!useProfile().data?.blocked_at

  const error = bookings.error ?? settings.error
  if (error) return <ErrorMessage error={error} />
  if (!bookings.data || !settings.data) return null
  if (blocked) {
    return (
      <>
        <BookingStepHeader title={t('bookings.changeTimeTitle')} backTo="/app/bookings" />
        <BlockedNotice />
      </>
    )
  }

  const booking = bookings.data.find((item) => item.id === bookingId)
  if (!booking || !canCustomerChange(booking, settings.data.cancel_notice_minutes)) {
    return <Navigate to="/app/bookings" replace />
  }

  const timeZone = settings.data.timezone
  const when = (iso: string) =>
    `${formatDateTime(iso, 'EEEE d MMMM', timeZone, locale)}, ${formatTime(iso, timeZone, locale)}`

  const confirm = () => {
    if (!selected) return
    reschedule.mutate(
      { bookingId: booking.id, startsAt: selected.slot_start },
      { onSuccess: () => navigate('/app/bookings', { replace: true, state: { moved: true } }) },
    )
  }

  return (
    <div className={selected ? 'pb-40' : ''}>
      <BookingStepHeader title={t('bookings.changeTimeTitle')} backTo="/app/bookings" />
      <p className="-mt-4 mb-6 text-neutral-600">
        {booking.service?.name ?? t('bookings.unknownService')} ·{' '}
        <span className="first-letter:uppercase">{t('bookings.currently', { when: when(booking.starts_at) })}</span>
      </p>

      <SlotPicker
        serviceId={booking.service_id}
        timeZone={timeZone}
        windowDays={settings.data.booking_window_days}
        selectedStart={selected?.slot_start}
        excludeBookingId={booking.id}
        onSelect={(slot) => {
          reschedule.reset()
          setSelected(slot)
        }}
      />

      {selected && (
        <div className="fixed inset-x-0 bottom-0 border-t border-neutral-200 bg-white px-4 py-4 shadow-lg">
          <div className="mx-auto max-w-lg">
            <p className="text-sm text-neutral-500">{t('bookings.newTime')}</p>
            <p className="font-medium text-neutral-900 first-letter:uppercase">{when(selected.slot_start)}</p>
            {reschedule.isError && <ErrorMessage error={reschedule.error} className="mt-2" />}
            <button
              type="button"
              onClick={confirm}
              disabled={reschedule.isPending}
              className="mt-3 w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
            >
              {reschedule.isPending ? t('booking.confirming') : t('bookings.confirmChange')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
