import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useBarberCreateBooking } from '../../shared/agenda'
import { useCustomer, useCustomerSearch, type CustomerSummary } from '../../shared/customers'
import { normalizePhone } from '../../shared/phone'
import { useAllServices } from '../../shared/services'
import { useShopSettings } from '../../shared/settings'
import { useNow } from '../../shared/useNow'
import { dateLocale, formatTime, isDayKey, todayKey, weekdayOfKey } from '../../shared/time'
import { useWorkingHours } from '../../shared/workingHours'
import { BookingStepHeader } from '../../components/BookingStepHeader'
import { ErrorMessage } from '../../components/ErrorMessage'
import { BookingTimeFields, DayBookings } from './BookingTimeFields'
import { inputClass, slotTimes } from './bookingForm'
import { LoadingBlock } from '../../components/LoadingBlock'

const QUARTER_HOUR = 15 * 60_000

export function NewBookingPage() {
  const settings = useShopSettings()
  const [searchParams] = useSearchParams()
  const customerId = searchParams.get('customer') ?? undefined
  const preset = useCustomer(customerId)

  const error = settings.error ?? preset.error
  if (error) return <ErrorMessage error={error} />
  if (!settings.data || (customerId && preset.isPending)) {
    return <LoadingBlock className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
  }

  const timeZone = settings.data.timezone
  const requested = searchParams.get('day')
  return (
    <NewBookingForm
      timeZone={timeZone}
      initialDay={isDayKey(requested) ? requested : todayKey(timeZone)}
      initialCustomer={preset.data ?? null}
    />
  )
}

function NewBookingForm({
  timeZone,
  initialDay,
  initialCustomer,
}: {
  timeZone: string
  initialDay: string
  initialCustomer: CustomerSummary | null
}) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const navigate = useNavigate()
  const now = useNow()
  const services = useAllServices()
  const hours = useWorkingHours().data
  const createBooking = useBarberCreateBooking()

  const [serviceInput, setServiceInput] = useState<string | null>(null)
  const [day, setDay] = useState(initialDay)
  const [timeInput, setTimeInput] = useState<string | null>(null)
  const [mode, setMode] = useState<'guest' | 'customer'>(initialCustomer ? 'customer' : 'guest')
  const [guestName, setGuestName] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [customer, setCustomer] = useState(initialCustomer)
  const [notes, setNotes] = useState('')

  const options = services.data ?? []
  const serviceId = serviceInput ?? options.find((row) => row.active)?.id ?? ''
  const service = options.find((row) => row.id === serviceId)

  const opensAt = isDayKey(day)
    ? hours
        ?.filter((row) => row.weekday === weekdayOfKey(day))
        .map((row) => row.start_time.slice(0, 5))
        .sort()[0]
    : undefined
  const defaultTime =
    day === todayKey(timeZone)
      ? formatTime(new Date(Math.ceil(now / QUARTER_HOUR) * QUARTER_HOUR).toISOString(), timeZone, locale)
      : (opensAt ?? '09:00')
  const time = timeInput ?? defaultTime
  const slot = slotTimes(day, time, service?.duration_minutes, timeZone)

  const phone = guestPhone.trim() ? normalizePhone(guestPhone) : undefined
  const phoneInvalid = phone === null
  const who = mode === 'customer' ? !!customer : !!guestName.trim() && !phoneInvalid
  const backTo = initialCustomer
    ? `/barber/manage/customers/${initialCustomer.id}`
    : `/barber?day=${isDayKey(day) ? day : initialDay}`

  return (
    <>
      <BookingStepHeader title={t('agenda.newTitle')} backTo={backTo} />

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!slot || !who) return
          createBooking.mutate(
            {
              serviceId,
              startsAt: slot.startsAt,
              notes: notes.trim() || undefined,
              ...(mode === 'customer'
                ? { customerId: customer?.id }
                : { guestName: guestName.trim(), guestPhone: phone ?? undefined }),
            },
            {
              onSuccess: (booking) =>
                navigate(`/barber/bookings/${booking.id}`, { replace: true, state: { notice: 'created' } }),
            },
          )
        }}
      >
        <div className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
          <BookingTimeFields
            services={options}
            serviceId={serviceId}
            onServiceChange={setServiceInput}
            day={day}
            onDayChange={setDay}
            time={time}
            onTimeChange={setTimeInput}
            endsAt={slot?.endsAt ?? null}
            timeZone={timeZone}
          />
        </div>

        <DayBookings day={day} timeZone={timeZone} />

        <fieldset className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
          <legend className="sr-only">{t('agenda.whoLabel')}</legend>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-neutral-100 p-1" role="radiogroup">
            {(['guest', 'customer'] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={mode === value}
                onClick={() => setMode(value)}
                className={`rounded-md px-3 py-2 text-sm font-medium ${
                  mode === value ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {value === 'guest' ? t('agenda.guestTab') : t('agenda.customerTab')}
              </button>
            ))}
          </div>

          {mode === 'guest' ? (
            <>
              <div>
                <label htmlFor="guest-name" className="text-sm font-medium text-neutral-700">
                  {t('agenda.guestName')}
                </label>
                <input
                  id="guest-name"
                  required
                  maxLength={100}
                  autoComplete="off"
                  value={guestName}
                  onChange={(event) => setGuestName(event.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="guest-phone" className="text-sm font-medium text-neutral-700">
                  {t('agenda.guestPhone')}
                </label>
                <input
                  id="guest-phone"
                  type="tel"
                  autoComplete="off"
                  value={guestPhone}
                  onChange={(event) => setGuestPhone(event.target.value)}
                  aria-invalid={phoneInvalid}
                  aria-describedby={phoneInvalid ? 'guest-phone-error' : undefined}
                  className={inputClass}
                />
                {phoneInvalid && (
                  <p id="guest-phone-error" className="mt-1 text-sm text-red-700">
                    {t('onboarding.phoneInvalid')}
                  </p>
                )}
              </div>
            </>
          ) : customer ? (
            <div className="flex items-start justify-between gap-3 rounded-lg bg-neutral-50 px-3 py-2.5 ring-1 ring-neutral-200">
              <CustomerLine customer={customer} />
              <button
                type="button"
                onClick={() => setCustomer(null)}
                className="shrink-0 text-sm font-medium text-neutral-700 underline underline-offset-2 hover:text-neutral-900"
              >
                {t('agenda.changeCustomer')}
              </button>
            </div>
          ) : (
            <CustomerPicker onSelect={setCustomer} />
          )}

          <div>
            <label htmlFor="booking-notes" className="text-sm font-medium text-neutral-700">
              {t('agenda.notesLabel')}
            </label>
            <textarea
              id="booking-notes"
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className={inputClass}
            />
          </div>
        </fieldset>

        {createBooking.isError && <ErrorMessage error={createBooking.error} />}

        <button
          type="submit"
          disabled={!slot || !who || createBooking.isPending}
          className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
        >
          {createBooking.isPending ? t('booking.confirming') : t('agenda.createConfirm')}
        </button>
      </form>
    </>
  )
}

function CustomerPicker({ onSelect }: { onSelect: (customer: CustomerSummary) => void }) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const search = useCustomerSearch(query)
  const searching = query.trim().length >= 2

  return (
    <div>
      <label htmlFor="customer-search" className="text-sm font-medium text-neutral-700">
        {t('agenda.searchLabel')}
      </label>
      <input
        id="customer-search"
        type="search"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className={inputClass}
      />
      {searching && search.isError && (
        <div className="mt-2">
          <ErrorMessage error={search.error} />
        </div>
      )}
      {searching && search.data && (
        search.data.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-600">{t('agenda.noCustomers')}</p>
        ) : (
          <ul className="mt-2 divide-y divide-neutral-200 rounded-lg ring-1 ring-neutral-200">
            {search.data.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => onSelect(row)}
                  className="w-full px-3 py-2.5 text-left hover:bg-neutral-50"
                >
                  <CustomerLine customer={row} />
                </button>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  )
}

function CustomerLine({ customer }: { customer: CustomerSummary }) {
  const { t } = useTranslation()

  return (
    <div className="min-w-0">
      <p className="truncate font-medium text-neutral-900">{customer.full_name?.trim() || t('agenda.unnamed')}</p>
      <p className="truncate text-sm text-neutral-600">{customer.phone ?? customer.email}</p>
    </div>
  )
}
