import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useProfile } from '../../shared/profile'
import { useMyBookings } from '../../shared/bookings'
import { splitBookings } from '../../shared/bookingStatus'
import { useShopSettings, type ShopSettings } from '../../shared/settings'
import { dateLocale, formatDateTime, formatTime } from '../../shared/time'
import { ChevronIcon } from '../../components/ChevronIcon'
import { ErrorMessage } from '../../components/ErrorMessage'
import { LoadingBlock } from '../../components/LoadingBlock'

export function CustomerHomePage() {
  const { t } = useTranslation()
  const profile = useProfile()
  const bookings = useMyBookings()
  const settings = useShopSettings()

  const firstName = profile.data?.full_name?.trim().split(/\s+/)[0]
  const next = bookings.data ? splitBookings(bookings.data).upcoming[0] : undefined
  const error = bookings.error ?? settings.error

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">
        {firstName ? t('home.greeting', { name: firstName }) : t('home.greetingNoName')}
      </h1>

      {error && <ErrorMessage error={error} className="mt-4" />}

      <section className="mt-6">
        <h2 className="text-sm font-medium text-neutral-600">{t('home.nextAppointment')}</h2>
        {!bookings.data || !settings.data ? (
          <LoadingBlock className="mt-2 h-24 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
        ) : next ? (
          <NextAppointment
            startsAt={next.starts_at}
            endsAt={next.ends_at}
            serviceName={next.service?.name ?? t('bookings.unknownService')}
            timeZone={settings.data.timezone}
          />
        ) : (
          <p className="mt-2 rounded-xl bg-white p-4 text-neutral-600 ring-1 ring-neutral-200">{t('home.noAppointment')}</p>
        )}
      </section>

      <Link
        to="/app/book"
        className="mt-6 block w-full rounded-lg bg-neutral-900 px-4 py-3 text-center font-medium text-white hover:bg-neutral-700"
      >
        {t('customer.book')}
      </Link>

      {settings.data && <ShopCard settings={settings.data} />}
    </>
  )
}

function NextAppointment({
  startsAt,
  endsAt,
  serviceName,
  timeZone,
}: {
  startsAt: string
  endsAt: string
  serviceName: string
  timeZone: string
}) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)

  return (
    <Link
      to="/app/bookings"
      className="mt-2 flex items-center gap-4 rounded-xl bg-white p-4 ring-1 ring-neutral-200 hover:ring-neutral-400"
    >
      <div className="min-w-0 flex-1">
        <p className="text-lg font-medium text-neutral-900 first-letter:uppercase">
          {formatDateTime(startsAt, 'EEEE d MMMM', timeZone, locale)}
        </p>
        <p className="text-neutral-600">
          {formatTime(startsAt, timeZone, locale)} – {formatTime(endsAt, timeZone, locale)} · {serviceName}
        </p>
        <p className="mt-2 text-sm font-medium text-neutral-900">{t('home.manage')}</p>
      </div>
      <ChevronIcon className="size-5 shrink-0 text-neutral-400" />
    </Link>
  )
}

function ShopCard({ settings }: { settings: ShopSettings }) {
  const { t } = useTranslation()
  if (!settings.shop_address && !settings.shop_phone) return null

  const mapsUrl = settings.shop_address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${settings.shop_name}, ${settings.shop_address}`)}`
    : null

  return (
    <section className="mt-8 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
      <h2 className="font-medium text-neutral-900">{settings.shop_name}</h2>
      {settings.shop_address && <p className="mt-1 text-neutral-600">{settings.shop_address}</p>}
      <div className="mt-3 flex gap-2">
        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-center text-sm font-medium text-neutral-900 hover:bg-neutral-50"
          >
            {t('home.directions')}
          </a>
        )}
        {settings.shop_phone && (
          <a
            href={`tel:${settings.shop_phone}`}
            className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-center text-sm font-medium text-neutral-900 hover:bg-neutral-50"
          >
            {t('bookings.callShop')}
          </a>
        )}
      </div>
    </section>
  )
}
