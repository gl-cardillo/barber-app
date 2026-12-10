import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { customerName, useAgendaBooking, useBarberMoveBooking, type AgendaBooking } from '../../shared/agenda'
import { useAllServices } from '../../shared/services'
import { useShopSettings } from '../../shared/settings'
import { dateLocale, dayKeyOf, formatTime } from '../../shared/time'
import { BookingStepHeader } from '../../components/BookingStepHeader'
import { ErrorMessage } from '../../components/ErrorMessage'
import { BookingTimeFields, DayBookings } from './BookingTimeFields'
import { slotTimes } from './bookingForm'
import { LoadingBlock } from '../../components/LoadingBlock'

export function MoveBookingPage() {
  const { t } = useTranslation()
  const { bookingId } = useParams()
  const booking = useAgendaBooking(bookingId)
  const settings = useShopSettings()
  const error = booking.error ?? settings.error
  const backTo = `/barber/bookings/${bookingId}`

  if (error) return <ErrorMessage error={error} />
  if (booking.isPending || !settings.data) {
    return <LoadingBlock className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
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
  const moveBooking = useBarberMoveBooking()

  const [serviceId, setServiceId] = useState(booking.service_id)
  const [day, setDay] = useState(dayKeyOf(booking.starts_at, timeZone))
  const [time, setTime] = useState(formatTime(booking.starts_at, timeZone, locale))

  const options = services.data ?? (booking.service ? [{ id: booking.service_id, active: true, ...booking.service }] : [])
  const service = options.find((row) => row.id === serviceId)
  const slot = slotTimes(day, time, service?.duration_minutes, timeZone)

  return (
    <>
      <BookingStepHeader title={t('agenda.moveTitle')} backTo={backTo} />

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!slot) return
          moveBooking.mutate(
            {
              bookingId: booking.id,
              startsAt: slot.startsAt,
              serviceId: serviceId !== booking.service_id ? serviceId : undefined,
            },
            { onSuccess: () => navigate(backTo, { replace: true, state: { notice: 'moved' } }) },
          )
        }}
      >
        <div className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
          <p className="font-medium text-neutral-900">{customerName(booking) ?? t('agenda.unnamed')}</p>
          <BookingTimeFields
            services={options}
            serviceId={serviceId}
            onServiceChange={setServiceId}
            day={day}
            onDayChange={setDay}
            time={time}
            onTimeChange={setTime}
            endsAt={slot?.endsAt ?? null}
            timeZone={timeZone}
          />
        </div>

        <DayBookings day={day} timeZone={timeZone} excludeId={booking.id} />

        {moveBooking.isError && <ErrorMessage error={moveBooking.error} />}

        <button
          type="submit"
          disabled={!slot || moveBooking.isPending}
          className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
        >
          {moveBooking.isPending ? t('booking.confirming') : t('agenda.moveConfirm')}
        </button>
      </form>
    </>
  )
}
