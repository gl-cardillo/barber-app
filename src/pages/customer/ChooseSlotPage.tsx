import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useActiveServices } from '../../shared/services'
import { useShopSettings } from '../../shared/settings'
import { BookingStepHeader } from '../../components/BookingStepHeader'
import { ErrorMessage } from '../../components/ErrorMessage'
import { SlotPicker } from '../../components/SlotPicker'

export function ChooseSlotPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { serviceId } = useParams()
  const services = useActiveServices()
  const settings = useShopSettings()

  const service = services.data?.find((item) => item.id === serviceId)
  const error = services.error ?? settings.error

  return (
    <>
      <BookingStepHeader step={2} title={t('booking.chooseSlot')} backTo="/app/book" />

      {error && <ErrorMessage error={error} />}

      {services.data && !service && (
        <div className="rounded-xl bg-white p-4 ring-1 ring-neutral-200">
          <p className="text-neutral-700">{t('errors.SERVICE_UNAVAILABLE')}</p>
          <Link to="/app/book" className="mt-3 inline-block font-medium text-neutral-900 underline">
            {t('booking.chooseService')}
          </Link>
        </div>
      )}

      {service && settings.data && (
        <>
          <p className="-mt-4 mb-6 text-neutral-600">
            {service.name} · {t('booking.minutes', { count: service.duration_minutes })}
          </p>
          <SlotPicker
            serviceId={service.id}
            timeZone={settings.data.timezone}
            windowDays={settings.data.booking_window_days}
            onSelect={(slot) =>
              navigate(`/app/book/${service.id}/confirm?start=${encodeURIComponent(slot.slot_start)}`)
            }
          />
        </>
      )}
    </>
  )
}
