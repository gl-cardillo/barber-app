import { useTranslation } from 'react-i18next'
import { formatPrice } from '../shared/money'
import { dateLocale, formatDateTime, formatTime } from '../shared/time'

type Props = {
  serviceName: string
  startsAt: string
  endsAt: string
  priceCents: number | null
  timeZone: string
}

export function BookingSummary({ serviceName, startsAt, endsAt, priceCents, timeZone }: Props) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)

  const rows = [
    { label: t('booking.service'), value: serviceName },
    { label: t('booking.date'), value: formatDateTime(startsAt, 'EEEE d MMMM', timeZone, locale) },
    { label: t('booking.time'), value: `${formatTime(startsAt, timeZone, locale)} – ${formatTime(endsAt, timeZone, locale)}` },
    ...(priceCents !== null ? [{ label: t('booking.price'), value: formatPrice(priceCents, i18n.resolvedLanguage) }] : []),
  ]

  return (
    <dl className="divide-y divide-neutral-100 rounded-xl bg-white px-4 ring-1 ring-neutral-200">
      {rows.map((row) => (
        <div key={row.label} className="flex justify-between gap-4 py-3">
          <dt className="text-neutral-500">{row.label}</dt>
          <dd className="text-right font-medium text-neutral-900 first-letter:uppercase">{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}
