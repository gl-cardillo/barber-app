import { useState, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBarberCancelBooking, useBarberSetNoShow, type AgendaBooking } from '../../shared/agenda'
import { ErrorMessage } from '../../components/ErrorMessage'
import { useConfirm } from '../../components/useConfirm'

const secondaryButton =
  'rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-center font-medium text-neutral-900 hover:bg-neutral-50 disabled:opacity-60'

export function BarberBookingActions({ booking, now }: { booking: AgendaBooking; now: number }) {
  const { t } = useTranslation()
  const setNoShow = useBarberSetNoShow()
  const { confirming, open, close, triggerRef, firstRef, titleId } = useConfirm<HTMLTextAreaElement>()

  const started = Date.parse(booking.starts_at) <= now
  const canChange = booking.status === 'booked' && Date.parse(booking.ends_at) > now
  const canMarkNoShow = booking.status === 'booked' && started
  const isNoShow = booking.status === 'no_show'

  if (!canChange && !canMarkNoShow && !isNoShow) return null
  if (confirming) return <CancelForm booking={booking} onClose={close} reasonRef={firstRef} titleId={titleId} />

  return (
    <section className="space-y-2">
      {canChange && (
        <div className="grid grid-cols-2 gap-2">
          <Link to={`/barber/bookings/${booking.id}/move`} className={secondaryButton}>
            {t('agenda.move')}
          </Link>
          <button type="button" ref={triggerRef} onClick={open} className={`${secondaryButton} text-red-700`}>
            {t('bookings.cancel')}
          </button>
        </div>
      )}
      {(canMarkNoShow || isNoShow) && (
        <button
          type="button"
          disabled={setNoShow.isPending}
          onClick={() => setNoShow.mutate({ bookingId: booking.id, noShow: !isNoShow })}
          className={`${secondaryButton} w-full`}
        >
          {isNoShow ? t('agenda.undoNoShow') : t('agenda.markNoShow')}
        </button>
      )}
      {setNoShow.isError && <ErrorMessage error={setNoShow.error} />}
    </section>
  )
}

function CancelForm({
  booking,
  onClose,
  reasonRef,
  titleId,
}: {
  booking: AgendaBooking
  onClose: () => void
  reasonRef: RefObject<HTMLTextAreaElement | null>
  titleId: string
}) {
  const { t } = useTranslation()
  const cancelBooking = useBarberCancelBooking()
  const [reason, setReason] = useState('')

  return (
    <form
      aria-labelledby={titleId}
      className="rounded-xl bg-white p-4 ring-1 ring-neutral-200"
      onSubmit={(event) => {
        event.preventDefault()
        cancelBooking.mutate({ bookingId: booking.id, reason: reason.trim() || undefined }, { onSuccess: onClose })
      }}
    >
      <p id={titleId} className="font-medium text-neutral-900">{t('agenda.cancelTitle')}</p>
      <label htmlFor="cancel-reason" className="mt-3 block text-sm font-medium text-neutral-700">
        {t('agenda.reasonLabel')}
      </label>
      <textarea
        id="cancel-reason"
        ref={reasonRef}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        maxLength={300}
        rows={2}
        placeholder={t('agenda.reasonPlaceholder')}
        className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-neutral-900 focus:border-neutral-900 focus:outline-none"
      />
      {booking.customer_id && <p className="mt-1 text-sm text-neutral-600">{t('agenda.reasonHint')}</p>}
      {cancelBooking.isError && <ErrorMessage error={cancelBooking.error} className="mt-2" />}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={onClose} disabled={cancelBooking.isPending} className={secondaryButton}>
          {t('bookings.keep')}
        </button>
        <button
          type="submit"
          disabled={cancelBooking.isPending}
          className="rounded-lg bg-red-700 px-4 py-2.5 font-medium text-white hover:bg-red-800 disabled:opacity-60"
        >
          {cancelBooking.isPending ? t('bookings.cancelling') : t('bookings.cancelYes')}
        </button>
      </div>
    </form>
  )
}
