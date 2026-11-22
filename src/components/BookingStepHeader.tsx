import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronIcon } from './ChevronIcon'

export function BookingStepHeader({ step, title, backTo }: { step?: number; title: string; backTo: string }) {
  const { t } = useTranslation()

  return (
    <div className="mb-6">
      <Link
        to={backTo}
        className="-ml-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-neutral-600 hover:bg-neutral-200/60"
      >
        <ChevronIcon direction="left" className="size-4" />
        {t('booking.back')}
      </Link>
      {step !== undefined && (
        <p className="mt-3 text-sm font-medium text-neutral-500">{t('booking.step', { step, total: 3 })}</p>
      )}
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900">{title}</h1>
    </div>
  )
}
