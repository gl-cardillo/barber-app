import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useActiveServices, type Service } from '../../shared/services'
import { useShopSettings } from '../../shared/settings'
import { useBookSlot } from '../../shared/bookings'
import { getErrorCode } from '../../shared/errors'
import { dayKeyOf } from '../../shared/time'
import { BookingStepHeader } from '../../components/BookingStepHeader'
import { BookingSummary } from '../../components/BookingSummary'
import { ErrorMessage } from '../../components/ErrorMessage'

export type BookingSuccessState = {
  serviceName: string
  startsAt: string
  endsAt: string
  priceCents: number | null
}

export function ConfirmBookingPage() {
  const { t } = useTranslation()
  const { serviceId } = useParams()
  const [searchParams] = useSearchParams()
  const services = useActiveServices()
  const settings = useShopSettings()

  const start = searchParams.get('start')
  const service = services.data?.find((item) => item.id === serviceId)
  const error = services.error ?? settings.error

  if (!start || Number.isNaN(Date.parse(start))) return <Navigate to={`/app/book/${serviceId}`} replace />
  if (services.data && !service) return <Navigate to="/app/book" replace />

  const backTo = settings.data
    ? `/app/book/${serviceId}?day=${dayKeyOf(start, settings.data.timezone)}`
    : `/app/book/${serviceId}`

  return (
    <>
      <BookingStepHeader step={3} title={t('booking.confirmTitle')} backTo={backTo} />
      {error && <ErrorMessage error={error} />}
      {service && settings.data && (
        <ConfirmForm service={service} startsAt={start} timeZone={settings.data.timezone} backTo={backTo} />
      )}
    </>
  )
}

function ConfirmForm({
  service,
  startsAt,
  timeZone,
  backTo,
}: {
  service: Service
  startsAt: string
  timeZone: string
  backTo: string
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const bookSlot = useBookSlot()
  const [notes, setNotes] = useState('')

  const endsAt = new Date(Date.parse(startsAt) + service.duration_minutes * 60_000).toISOString()
  const slotTaken = bookSlot.isError && getErrorCode(bookSlot.error) === 'SLOT_UNAVAILABLE'

  const submit = (event: FormEvent) => {
    event.preventDefault()
    bookSlot.mutate(
      { serviceId: service.id, startsAt, notes: notes.trim() || undefined },
      {
        onSuccess: (booking) => {
          const state: BookingSuccessState = {
            serviceName: service.name,
            startsAt: booking.starts_at,
            endsAt: booking.ends_at,
            priceCents: service.price_cents,
          }
          navigate('/app/book/success', { replace: true, state })
        },
      },
    )
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <BookingSummary
        serviceName={service.name}
        startsAt={startsAt}
        endsAt={endsAt}
        priceCents={service.price_cents}
        timeZone={timeZone}
      />

      <label className="block">
        <span className="text-sm font-medium text-neutral-700">{t('booking.notesLabel')}</span>
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={500}
          rows={3}
          placeholder={t('booking.notesPlaceholder')}
          className="mt-1 block w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900"
        />
      </label>

      {bookSlot.isError && (
        <div className="space-y-2">
          <ErrorMessage error={bookSlot.error} />
          {slotTaken && (
            <Link to={backTo} replace className="inline-block text-sm font-medium text-neutral-900 underline">
              {t('booking.chooseAnotherTime')}
            </Link>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={bookSlot.isPending || slotTaken}
        className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {bookSlot.isPending ? t('booking.confirming') : t('booking.confirm')}
      </button>
      <p className="text-center text-sm text-neutral-500">{t('booking.payInShop')}</p>
    </form>
  )
}
