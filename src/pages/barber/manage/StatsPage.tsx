import { Fragment, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { formatPrice } from '../../../shared/money'
import { useShopSettings } from '../../../shared/settings'
import {
  bucketByDay,
  isStatsPeriod,
  periodRange,
  statsPeriods,
  useBarberStats,
  type BarberStats,
  type DayBucket,
  type DayRange,
} from '../../../shared/stats'
import { addDaysToKey, dateLocale, formatDayKey, todayKey } from '../../../shared/time'
import { BookingStepHeader } from '../../../components/BookingStepHeader'
import { ErrorMessage } from '../../../components/ErrorMessage'
import { LoadingBlock } from '../../../components/LoadingBlock'

const barColor = '#257de0'
const barActive = '#1859a6'
const heatRamp = ['#d3e5fa', '#a2c8f3', '#6aa6ea', '#257de0', '#1859a6']
// monday first
const weekOrder = [1, 2, 3, 4, 5, 6, 0]
const aSunday = '2023-01-01'

export function StatsPage() {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const [params, setParams] = useSearchParams()
  const requested = params.get('period')
  const period = isStatsPeriod(requested) ? requested : 'thisMonth'
  const timeZone = useShopSettings().data?.timezone
  const range = timeZone ? periodRange(period, todayKey(timeZone)) : undefined
  const stats = useBarberStats(range, timeZone)

  return (
    <>
      <BookingStepHeader title={t('stats.title')} backTo="/barber/manage" />

      <div className="space-y-4">
        <div role="group" aria-label={t('stats.periodLabel')} className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-200/60 p-1 sm:grid-cols-4">
          {statsPeriods.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === period}
              onClick={() => setParams(value === 'thisMonth' ? {} : { period: value }, { replace: true })}
              className={`rounded-lg px-2 py-1.5 text-sm font-medium ${
                value === period ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {t(`stats.periods.${value}`)}
            </button>
          ))}
        </div>

        {range && (
          <p className="px-1 text-sm text-neutral-600">
            {formatDayKey(range.from, 'd MMM', locale)} – {formatDayKey(range.to, 'd MMM yyyy', locale)}
          </p>
        )}

        {stats.error ? (
          <ErrorMessage error={stats.error} />
        ) : !stats.data || !range ? (
          <LoadingBlock className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
        ) : (
          <StatsBody stats={stats.data} range={range} />
        )}
      </div>
    </>
  )
}

function StatsBody({ stats, range }: { stats: BarberStats; range: DayRange }) {
  const { t, i18n } = useTranslation()
  const { totals } = stats
  const attended = totals.done + totals.no_shows
  const cancelled = totals.cancelled_customer + totals.cancelled_barber

  const tiles = [
    { label: t('stats.done'), value: totals.done },
    { label: t('stats.revenue'), value: formatPrice(totals.revenue_cents, i18n.resolvedLanguage) },
    {
      label: t('stats.noShowRate'),
      value: attended ? `${Math.round((totals.no_shows / attended) * 100)}%` : '–',
      note: t('stats.noShowsOf', { count: totals.no_shows, total: attended }),
    },
    {
      label: t('stats.cancellations'),
      value: cancelled,
      note: t('stats.cancelledSplit', { customer: totals.cancelled_customer, barber: totals.cancelled_barber }),
    },
    { label: t('stats.newCustomers'), value: totals.new_customers },
    ...(totals.upcoming ? [{ label: t('stats.upcoming'), value: totals.upcoming }] : []),
  ]

  return (
    <>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-xl bg-white p-3 ring-1 ring-neutral-200">
            <dt className="text-xs font-medium text-neutral-600">{tile.label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums text-neutral-900">{tile.value}</dd>
            {tile.note && <dd className="mt-0.5 text-xs text-neutral-600">{tile.note}</dd>}
          </div>
        ))}
      </dl>
      <p className="px-1 text-xs text-neutral-600">{t('stats.revenueNote')}</p>

      {totals.done + totals.upcoming + totals.no_shows === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-neutral-600 ring-1 ring-neutral-200">{t('stats.empty')}</p>
      ) : (
        <>
          <VolumeChart buckets={bucketByDay(stats.by_day, range)} />
          <SlotHeatmap slots={stats.by_slot} />
          <ServiceBars services={stats.by_service} />
        </>
      )}
    </>
  )
}

function ChartCard({ title, caption, children }: { title: string; caption: string; children: ReactNode }) {
  return (
    <section className="rounded-xl bg-white p-4 ring-1 ring-neutral-200">
      <h2 className="font-medium text-neutral-900">{title}</h2>
      <p className="mt-0.5 min-h-5 text-sm text-neutral-600" aria-live="polite">
        {caption}
      </p>
      {children}
    </section>
  )
}

function TableToggle({ children }: { children: ReactNode }) {
  const { t } = useTranslation()

  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer font-medium text-neutral-600 hover:text-neutral-900">{t('stats.asTable')}</summary>
      <div className="mt-2 max-h-72 overflow-y-auto">{children}</div>
    </details>
  )
}

const th = 'py-1.5 pr-3 text-left font-medium text-neutral-600'
const td = 'py-1.5 pr-3 text-neutral-900'
const tdNum = 'py-1.5 text-right tabular-nums text-neutral-900'

function VolumeChart({ buckets }: { buckets: DayBucket[] }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const [active, setActive] = useState<number | null>(null)
  const weekly = buckets.some((bucket) => bucket.from !== bucket.to)
  const max = Math.max(1, ...buckets.map((bucket) => bucket.count))

  const label = (bucket: DayBucket) =>
    weekly
      ? `${formatDayKey(bucket.from, 'd MMM', locale)} – ${formatDayKey(bucket.to, 'd MMM', locale)}`
      : formatDayKey(bucket.from, 'EEE d MMM', locale)

  const current = active === null ? undefined : buckets[active]
  const caption = current
    ? `${label(current)}: ${t('stats.appointments', { count: current.count })}`
    : t('stats.chartHint')

  return (
    <ChartCard title={t(weekly ? 'stats.perWeek' : 'stats.perDay')} caption={caption}>
      <div className="relative mt-6 h-32 border-b border-[#c2c2c2]" onPointerLeave={() => setActive(null)}>
        <div className="absolute inset-x-0 top-0 border-t border-[#e7e7e7]" aria-hidden="true" />
        <span className="absolute -top-5 right-0 text-xs tabular-nums text-neutral-600" aria-hidden="true">
          {max}
        </span>
        <div className="relative flex h-full items-end gap-0.5" aria-hidden="true">
          {buckets.map((bucket, index) => (
            <div
              key={bucket.from}
              onPointerEnter={() => setActive(index)}
              onPointerDown={() => setActive(index)}
              className="flex h-full min-w-0 flex-1 items-end justify-center"
            >
              <div
                className="w-full max-w-6 rounded-t"
                style={{
                  height: `${(bucket.count / max) * 100}%`,
                  backgroundColor: index === active ? barActive : barColor,
                }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between text-xs text-neutral-600">
        <span>{formatDayKey(buckets[0].from, 'd MMM', locale)}</span>
        <span>{formatDayKey(buckets.at(-1)!.to, 'd MMM', locale)}</span>
      </div>

      <TableToggle>
        <table className="w-full">
          <thead>
            <tr>
              <th className={th}>{t(weekly ? 'stats.colWeek' : 'stats.colDay')}</th>
              <th className={`${th} text-right`}>{t('stats.colCount')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {buckets.map((bucket) => (
              <tr key={bucket.from}>
                <td className={`${td} first-letter:uppercase`}>{label(bucket)}</td>
                <td className={tdNum}>{bucket.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableToggle>
    </ChartCard>
  )
}

function SlotHeatmap({ slots }: { slots: BarberStats['by_slot'] }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const [active, setActive] = useState<string | null>(null)

  const counts = new Map(slots.map((slot) => [`${slot.weekday}-${slot.hour}`, slot.count]))
  const weekdays = weekOrder.filter((weekday) => slots.some((slot) => slot.weekday === weekday))
  const hourList = slots.map((slot) => slot.hour)
  const hours = Array.from({ length: Math.max(...hourList) - Math.min(...hourList) + 1 }, (_, i) => Math.min(...hourList) + i)
  const max = Math.max(1, ...slots.map((slot) => slot.count))

  const dayName = (weekday: number, pattern: string) => formatDayKey(addDaysToKey(aSunday, weekday), pattern, locale)
  const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`
  const color = (count: number) =>
    count ? heatRamp[Math.min(heatRamp.length - 1, Math.floor((count / max) * heatRamp.length))] : undefined

  const [activeDay, activeHour] = active ? active.split('-').map(Number) : []
  const caption = active
    ? `${dayName(activeDay, 'EEEE')} ${hourLabel(activeHour)}–${hourLabel(activeHour + 1)}: ${t('stats.appointments', { count: counts.get(active) ?? 0 })}`
    : t('stats.heatHint')

  const ranked = [...slots].sort((a, b) => b.count - a.count || a.weekday - b.weekday || a.hour - b.hour)

  return (
    <ChartCard title={t('stats.busiest')} caption={caption}>
      <div
        className="mt-3 grid gap-0.5 text-xs text-neutral-600"
        style={{ gridTemplateColumns: `auto repeat(${hours.length}, minmax(0, 1fr))` }}
        onPointerLeave={() => setActive(null)}
        aria-hidden="true"
      >
        <span />
        {hours.map((hour) => (
          <span key={hour} className="text-center tabular-nums">
            {hour}
          </span>
        ))}
        {weekdays.map((weekday) => (
          <Fragment key={weekday}>
            <span className="pr-2 first-letter:uppercase">{dayName(weekday, 'EEE')}</span>
            {hours.map((hour) => {
              const key = `${weekday}-${hour}`
              const count = counts.get(key) ?? 0
              return (
                <div
                  key={key}
                  onPointerEnter={() => setActive(key)}
                  onPointerDown={() => setActive(key)}
                  className={`h-7 rounded-sm ${count ? '' : 'bg-neutral-100'} ${active === key ? 'ring-2 ring-neutral-900' : ''}`}
                  style={{ backgroundColor: color(count) }}
                />
              )
            })}
          </Fragment>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 text-xs text-neutral-600" aria-hidden="true">
        <span>{t('stats.fewer')}</span>
        {heatRamp.map((step) => (
          <span key={step} className="size-3 rounded-sm" style={{ backgroundColor: step }} />
        ))}
        <span>{t('stats.more')}</span>
      </div>

      <TableToggle>
        <table className="w-full">
          <thead>
            <tr>
              <th className={th}>{t('stats.colWeekday')}</th>
              <th className={th}>{t('stats.colHour')}</th>
              <th className={`${th} text-right`}>{t('stats.colCount')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {ranked.map((slot) => (
              <tr key={`${slot.weekday}-${slot.hour}`}>
                <td className={`${td} first-letter:uppercase`}>{dayName(slot.weekday, 'EEEE')}</td>
                <td className={`${td} tabular-nums`}>{hourLabel(slot.hour)}</td>
                <td className={tdNum}>{slot.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableToggle>
    </ChartCard>
  )
}

function ServiceBars({ services }: { services: BarberStats['by_service'] }) {
  const { t, i18n } = useTranslation()
  const max = Math.max(1, ...services.map((service) => service.count))

  if (services.length === 0) return null

  return (
    <section className="rounded-xl bg-white p-4 ring-1 ring-neutral-200">
      <h2 className="font-medium text-neutral-900">{t('stats.byService')}</h2>
      <ul className="mt-3 space-y-3">
        {services.map((service) => (
          <li key={service.name}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate text-neutral-900">{service.name || t('bookings.unknownService')}</span>
              <span className="shrink-0 tabular-nums text-neutral-600">
                {service.count} · {formatPrice(service.revenue_cents, i18n.resolvedLanguage)}
              </span>
            </div>
            <div className="mt-1 h-3">
              <div
                className="h-full rounded-r"
                style={{ width: `${(service.count / max) * 100}%`, backgroundColor: barColor }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
