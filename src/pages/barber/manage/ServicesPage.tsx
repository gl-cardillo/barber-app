import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { formatPrice } from '../../../shared/money'
import { useAllServices, useReorderServices, type Service } from '../../../shared/services'
import { BookingStepHeader } from '../../../components/BookingStepHeader'
import { ChevronIcon } from '../../../components/ChevronIcon'
import { ErrorMessage } from '../../../components/ErrorMessage'
import { LoadingBlock } from '../../../components/LoadingBlock'

export function ServicesPage() {
  const { t, i18n } = useTranslation()
  const services = useAllServices()
  const reorder = useReorderServices()

  const move = (list: Service[], index: number, offset: -1 | 1) => {
    const next = [...list]
    ;[next[index], next[index + offset]] = [next[index + offset], next[index]]
    reorder.mutate(next)
  }

  const arrowButton =
    'rounded-md p-1.5 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-30 disabled:hover:bg-transparent'

  return (
    <>
      <BookingStepHeader title={t('manage.services')} backTo="/barber/manage" />

      <Link
        to="/barber/manage/services/new"
        className="block rounded-lg bg-neutral-900 px-4 py-3 text-center font-medium text-white hover:bg-neutral-700"
      >
        {t('manage.addService')}
      </Link>

      <div className="mt-6">
        {services.isError ? (
          <ErrorMessage error={services.error} />
        ) : !services.data ? (
          <LoadingBlock className="h-40 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
        ) : services.data.length === 0 ? (
          <p className="rounded-xl bg-white p-6 text-center text-neutral-600 ring-1 ring-neutral-200">
            {t('manage.noServices')}
          </p>
        ) : (
          <ul className="divide-y divide-neutral-200 rounded-xl bg-white ring-1 ring-neutral-200">
            {services.data.map((service, index, list) => (
              <li key={service.id} className="flex items-center gap-2 px-2 py-2">
                <div className="flex shrink-0 flex-col">
                  <button
                    type="button"
                    onClick={() => move(list, index, -1)}
                    disabled={index === 0 || reorder.isPending}
                    className={arrowButton}
                    aria-label={t('manage.moveUp', { name: service.name })}
                  >
                    <ChevronIcon direction="up" className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(list, index, 1)}
                    disabled={index === list.length - 1 || reorder.isPending}
                    className={arrowButton}
                    aria-label={t('manage.moveDown', { name: service.name })}
                  >
                    <ChevronIcon direction="down" className="size-4" />
                  </button>
                </div>
                <Link
                  to={`/barber/manage/services/${service.id}`}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-2 hover:bg-neutral-50"
                >
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-medium ${service.active ? 'text-neutral-900' : 'text-neutral-600'}`}>
                      {service.name}
                    </p>
                    <p className="text-sm text-neutral-600">
                      {t('booking.minutes', { count: service.duration_minutes })}
                      {service.price_cents !== null && ` · ${formatPrice(service.price_cents, i18n.resolvedLanguage)}`}
                    </p>
                  </div>
                  {!service.active && (
                    <span className="shrink-0 rounded-md bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600">
                      {t('manage.hidden')}
                    </span>
                  )}
                  <ChevronIcon className="size-5 shrink-0 text-neutral-400" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {reorder.isError && <ErrorMessage error={reorder.error} className="mt-3" />}
      </div>
    </>
  )
}
