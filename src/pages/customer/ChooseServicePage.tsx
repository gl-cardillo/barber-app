import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useActiveServices, type Service } from '../../shared/services'
import { formatPrice } from '../../shared/money'
import { useProfile } from '../../shared/profile'
import { BlockedNotice } from '../../components/BlockedNotice'
import { BookingStepHeader } from '../../components/BookingStepHeader'
import { ChevronIcon } from '../../components/ChevronIcon'
import { ErrorMessage } from '../../components/ErrorMessage'
import { LoadingBlock } from '../../components/LoadingBlock'

export function ChooseServicePage() {
  const { t } = useTranslation()
  const services = useActiveServices()
  const blocked = !!useProfile().data?.blocked_at

  if (blocked) {
    return (
      <>
        <BookingStepHeader title={t('booking.chooseService')} backTo="/app" />
        <BlockedNotice />
      </>
    )
  }

  return (
    <>
      <BookingStepHeader step={1} title={t('booking.chooseService')} backTo="/app" />

      {services.isPending && (
        <div className="space-y-3">
          {[0, 1, 2].map((index) => (
            <LoadingBlock key={index} className="h-20 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
          ))}
        </div>
      )}

      {services.isError && <ErrorMessage error={services.error} />}

      {services.data?.length === 0 && <p className="text-neutral-600">{t('booking.noServices')}</p>}

      {!!services.data?.length && (
        <>
          <ul className="space-y-3">
            {services.data.map((service) => (
              <li key={service.id}>
                <ServiceCard service={service} />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-center text-sm text-neutral-600">{t('booking.payInShop')}</p>
        </>
      )}
    </>
  )
}

function ServiceCard({ service }: { service: Service }) {
  const { t, i18n } = useTranslation()

  return (
    <Link
      to={`/app/book/${service.id}`}
      className="flex items-center gap-4 rounded-xl bg-white p-4 ring-1 ring-neutral-200 hover:ring-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:outline-none"
    >
      <div className="min-w-0 flex-1">
        <p className="font-medium text-neutral-900">{service.name}</p>
        {service.description && <p className="mt-0.5 text-sm text-neutral-600">{service.description}</p>}
        <p className="mt-1 text-sm text-neutral-600">{t('booking.minutes', { count: service.duration_minutes })}</p>
      </div>
      {service.price_cents !== null && (
        <span className="shrink-0 font-medium text-neutral-900">{formatPrice(service.price_cents, i18n.resolvedLanguage)}</span>
      )}
      <ChevronIcon className="size-5 shrink-0 text-neutral-400" />
    </Link>
  )
}
