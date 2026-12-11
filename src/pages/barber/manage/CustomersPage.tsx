import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useCustomerStats, type CustomerStats } from '../../../shared/customers'
import { useShopSettings } from '../../../shared/settings'
import { dateLocale, formatDateTime } from '../../../shared/time'
import { BookingStepHeader } from '../../../components/BookingStepHeader'
import { ChevronIcon } from '../../../components/ChevronIcon'
import { ErrorMessage } from '../../../components/ErrorMessage'
import { inputClass } from '../bookingForm'
import { LoadingBlock } from '../../../components/LoadingBlock'

type Sort = 'name' | 'recent' | 'noShows'

const sorters: Record<Sort, (a: CustomerStats, b: CustomerStats) => number> = {
  name: () => 0,
  recent: (a, b) => (b.last_visit ?? '').localeCompare(a.last_visit ?? ''),
  noShows: (a, b) => b.no_shows - a.no_shows || b.visits - a.visits,
}

const matches = (customer: CustomerStats, query: string) =>
  [customer.full_name, customer.phone, customer.email].some((value) => value?.toLowerCase().includes(query))

export function CustomersPage() {
  const { t } = useTranslation()
  const customers = useCustomerStats()
  const timeZone = useShopSettings().data?.timezone
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('name')

  const term = query.trim().toLowerCase()
  const shown = (customers.data ?? []).filter((customer) => !term || matches(customer, term)).sort(sorters[sort])

  return (
    <>
      <BookingStepHeader title={t('customers.title')} backTo="/barber/manage" />

      <div className="grid gap-x-2 min-[400px]:grid-cols-[1fr_auto]">
        <div>
          <label htmlFor="customers-search" className="sr-only">
            {t('agenda.searchLabel')}
          </label>
          <input
            id="customers-search"
            type="search"
            autoComplete="off"
            placeholder={t('agenda.searchLabel')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="customers-sort" className="sr-only">
            {t('customers.sortLabel')}
          </label>
          <select
            id="customers-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as Sort)}
            className={inputClass}
          >
            <option value="name">{t('customers.sortName')}</option>
            <option value="recent">{t('customers.sortRecent')}</option>
            <option value="noShows">{t('customers.sortNoShows')}</option>
          </select>
        </div>
      </div>

      <div className="mt-4">
        {customers.isError ? (
          <ErrorMessage error={customers.error} />
        ) : !customers.data || !timeZone ? (
          <LoadingBlock className="h-40 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
        ) : (
          <>
            <p className="px-1 text-sm text-neutral-600">{t('customers.count', { count: shown.length })}</p>
            {shown.length === 0 ? (
              <p className="mt-3 rounded-xl bg-white p-6 text-center text-neutral-600 ring-1 ring-neutral-200">
                {customers.data.length === 0 ? t('customers.none') : t('agenda.noCustomers')}
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-neutral-200 rounded-xl bg-white ring-1 ring-neutral-200">
                {shown.map((customer) => (
                  <li key={customer.id}>
                    <CustomerRow customer={customer} timeZone={timeZone} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </>
  )
}

function CustomerRow({ customer, timeZone }: { customer: CustomerStats; timeZone: string }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)

  return (
    <Link
      to={`/barber/manage/customers/${customer.id}`}
      className="flex items-center gap-3 px-4 py-3 hover:bg-neutral-50"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-neutral-900">{customer.full_name?.trim() || t('agenda.unnamed')}</p>
        <p className="truncate text-sm text-neutral-600">
          {t('customers.visits', { count: customer.visits })}
          {customer.no_shows > 0 && (
            <span className="font-medium text-red-700"> · {t('customers.noShows', { count: customer.no_shows })}</span>
          )}
          {customer.next_booking &&
            ` · ${t('customers.next', { when: formatDateTime(customer.next_booking, 'd MMM HH:mm', timeZone, locale) })}`}
        </p>
      </div>
      {customer.blocked_at && (
        <span className="shrink-0 rounded-md bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
          {t('customers.blockedBadge')}
        </span>
      )}
      <ChevronIcon className="size-5 shrink-0 text-neutral-400" />
    </Link>
  )
}
