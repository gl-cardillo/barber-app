import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { customerName, useBookedBetween } from '../../shared/agenda'
import { useShopSettings } from '../../shared/settings'
import { useCreateTimeOff } from '../../shared/timeOff'
import { addDaysToKey, dateLocale, dayStartIso, formatDateTime, formatTime, isDayKey, todayKey, weekdayOfKey, zonedIso } from '../../shared/time'
import { useWorkingHours } from '../../shared/workingHours'
import { BookingStepHeader } from '../../components/BookingStepHeader'
import { ErrorMessage } from '../../components/ErrorMessage'
import { inputClass } from './bookingForm'
import { LoadingBlock } from '../../components/LoadingBlock'

const timePattern = /^\d{2}:\d{2}$/

function addHour(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return `${String(Math.min(hours + 1, 23)).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function NewTimeOffPage() {
  const settings = useShopSettings()
  const [searchParams] = useSearchParams()

  if (settings.error) return <ErrorMessage error={settings.error} />
  if (!settings.data) {
    return <LoadingBlock className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
  }

  const timeZone = settings.data.timezone
  const requested = searchParams.get('day')
  const initialDay = isDayKey(requested) ? requested : todayKey(timeZone)
  return <TimeOffForm timeZone={timeZone} initialDay={initialDay} fromManage={searchParams.get('from') === 'manage'} />
}

function TimeOffForm({ timeZone, initialDay, fromManage }: { timeZone: string; initialDay: string; fromManage: boolean }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)
  const navigate = useNavigate()
  const hours = useWorkingHours().data
  const createTimeOff = useCreateTimeOff()

  const [day, setDay] = useState(initialDay)
  const [allDay, setAllDay] = useState(fromManage)
  const [untilInput, setUntilInput] = useState<string | null>(null)
  const [fromInput, setFromInput] = useState<string | null>(null)
  const [toInput, setToInput] = useState<string | null>(null)
  const [reason, setReason] = useState('')

  const validDay = isDayKey(day)
  const opensAt = validDay
    ? hours
        ?.filter((row) => row.weekday === weekdayOfKey(day))
        .map((row) => row.start_time.slice(0, 5))
        .sort()[0]
    : undefined
  const from = fromInput ?? opensAt ?? '09:00'
  const to = toInput ?? addHour(from)

  const until = untilInput ?? day
  const untilValid = isDayKey(until) && until >= day
  const untilShown = allDay && validDay && !untilValid
  const rangeInvalid = timePattern.test(from) && timePattern.test(to) && from >= to

  const range = !validDay
    ? null
    : allDay
      ? untilValid
        ? { startsAt: dayStartIso(day, timeZone), endsAt: dayStartIso(addDaysToKey(until, 1), timeZone) }
        : null
      : timePattern.test(from) && timePattern.test(to) && from < to
        ? { startsAt: zonedIso(day, from, timeZone), endsAt: zonedIso(day, to, timeZone) }
        : null
  const multiDay = allDay && untilValid && until !== day

  const overlapping = useBookedBetween(range?.startsAt ?? null, range?.endsAt ?? null).data ?? []
  const backTo = fromManage ? '/barber/manage/time-off' : `/barber?day=${validDay ? day : initialDay}`

  return (
    <>
      <BookingStepHeader title={t('timeOff.title')} backTo={backTo} />

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!range) return
          createTimeOff.mutate(
            { ...range, reason: reason.trim() || undefined },
            { onSuccess: () => navigate(backTo, { replace: true }) },
          )
        }}
      >
        <div className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
          <label className="flex items-center gap-2 text-sm font-medium text-neutral-700">
            <input
              type="checkbox"
              checked={allDay}
              onChange={(event) => setAllDay(event.target.checked)}
              className="size-4 accent-neutral-900"
            />
            {t('timeOff.wholeDays')}
          </label>

          <div className={allDay ? 'grid grid-cols-2 gap-3' : undefined}>
            <div>
              <label htmlFor="time-off-day" className="text-sm font-medium text-neutral-700">
                {allDay ? t('timeOff.fromDay') : t('booking.date')}
              </label>
              <input
                id="time-off-day"
                type="date"
                required
                value={day}
                onChange={(event) => setDay(event.target.value)}
                className={inputClass}
              />
            </div>
            {allDay && (
              <div>
                <label htmlFor="time-off-until" className="text-sm font-medium text-neutral-700">
                  {t('timeOff.untilDay')}
                </label>
                <input
                  id="time-off-until"
                  type="date"
                  required
                  min={validDay ? day : undefined}
                  value={until}
                  onChange={(event) => setUntilInput(event.target.value)}
                  aria-invalid={!untilValid}
                  aria-describedby={untilShown ? 'time-off-until-error' : undefined}
                  className={inputClass}
                />
              </div>
            )}
          </div>
          {untilShown && <p id="time-off-until-error" className="text-sm text-red-700">{t('timeOff.untilBeforeFrom')}</p>}

          {!allDay && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="time-off-from" className="text-sm font-medium text-neutral-700">
                  {t('timeOff.from')}
                </label>
                <input
                  id="time-off-from"
                  type="time"
                  required
                  step={300}
                  value={from}
                  onChange={(event) => setFromInput(event.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="time-off-to" className="text-sm font-medium text-neutral-700">
                  {t('timeOff.to')}
                </label>
                <input
                  id="time-off-to"
                  type="time"
                  required
                  step={300}
                  value={to}
                  onChange={(event) => setToInput(event.target.value)}
                  aria-invalid={rangeInvalid}
                  aria-describedby={rangeInvalid ? 'time-off-to-error' : undefined}
                  className={inputClass}
                />
              </div>
            </div>
          )}
          {!allDay && rangeInvalid && (
            <p id="time-off-to-error" className="text-sm text-red-700">{t('timeOff.endBeforeStart')}</p>
          )}

          <div>
            <label htmlFor="time-off-reason" className="text-sm font-medium text-neutral-700">
              {t('agenda.reasonLabel')}
            </label>
            <input
              id="time-off-reason"
              maxLength={200}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t('timeOff.reasonPlaceholder')}
              className={inputClass}
            />
            <p className="mt-1 text-sm text-neutral-600">{t('timeOff.reasonHint')}</p>
          </div>
        </div>

        {overlapping.length > 0 && (
          <section className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            <p className="font-medium">{t('timeOff.overlapping', { count: overlapping.length })}</p>
            <ul className="mt-1 space-y-0.5 tabular-nums">
              {overlapping.map((row) => (
                <li key={row.id}>
                  {multiDay && `${formatDateTime(row.starts_at, 'd MMM', timeZone, locale)} `}
                  {formatTime(row.starts_at, timeZone, locale)}–{formatTime(row.ends_at, timeZone, locale)}{' '}
                  {customerName(row) ?? t('agenda.unnamed')}
                </li>
              ))}
            </ul>
          </section>
        )}

        {createTimeOff.isError && <ErrorMessage error={createTimeOff.error} />}

        <button
          type="submit"
          disabled={!range || createTimeOff.isPending}
          className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
        >
          {createTimeOff.isPending ? t('onboarding.saving') : t('timeOff.confirm')}
        </button>
      </form>
    </>
  )
}
