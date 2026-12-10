import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useShopSettings, useUpdateSettings, type ShopSettings } from '../../../shared/settings'
import { BookingStepHeader } from '../../../components/BookingStepHeader'
import { ErrorMessage } from '../../../components/ErrorMessage'
import { inputClass } from '../bookingForm'
import { LoadingBlock } from '../../../components/LoadingBlock'

type RuleKey =
  | 'booking_window_days'
  | 'min_notice_minutes'
  | 'cancel_notice_minutes'
  | 'max_upcoming_per_customer'
  | 'slot_step_minutes'

const NOTICE_OPTIONS = [0, 15, 30, 60, 120, 180, 360, 720, 1440, 2880]

const RULES: { key: RuleKey; options: number[]; unit: 'days' | 'minutes' | 'count' }[] = [
  { key: 'booking_window_days', options: [7, 14, 21, 30, 60, 90], unit: 'days' },
  { key: 'min_notice_minutes', options: NOTICE_OPTIONS, unit: 'minutes' },
  { key: 'cancel_notice_minutes', options: NOTICE_OPTIONS, unit: 'minutes' },
  { key: 'max_upcoming_per_customer', options: [1, 2, 3, 4, 5, 10], unit: 'count' },
  { key: 'slot_step_minutes', options: [5, 10, 15, 20, 30, 60], unit: 'minutes' },
]

const pickRules = (settings: ShopSettings) =>
  Object.fromEntries(RULES.map(({ key }) => [key, settings[key]])) as Record<RuleKey, number>

export function RulesPage() {
  const { t } = useTranslation()
  const settings = useShopSettings()

  return (
    <>
      <BookingStepHeader title={t('rules.title')} backTo="/barber/manage" />
      {settings.error ? (
        <ErrorMessage error={settings.error} />
      ) : !settings.data ? (
        <LoadingBlock className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
      ) : (
        <RulesForm settings={settings.data} />
      )}
    </>
  )
}

function RulesForm({ settings }: { settings: ShopSettings }) {
  const { t } = useTranslation()
  const update = useUpdateSettings()
  const [values, setValues] = useState(() => pickRules(settings))
  const [saved, setSaved] = useState(() => pickRules(settings))
  const [justSaved, setJustSaved] = useState(false)

  const dirty = RULES.some(({ key }) => values[key] !== saved[key])

  const optionLabel = (value: number, unit: 'days' | 'minutes' | 'count') => {
    if (unit === 'days') return t('rules.days', { count: value })
    if (unit === 'count') return String(value)
    if (value === 0) return t('rules.none')
    if (value % 1440 === 0) return t('rules.days', { count: value / 1440 })
    if (value % 60 === 0) return t('rules.hours', { count: value / 60 })
    return t('booking.minutes', { count: value })
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        update.mutate(values, {
          onSuccess: () => {
            setSaved(values)
            setJustSaved(true)
          },
        })
      }}
    >
      <div className="divide-y divide-neutral-200 rounded-xl bg-white ring-1 ring-neutral-200">
        {RULES.map(({ key, options, unit }) => {
          const choices = options.includes(values[key]) ? options : [...options, values[key]].sort((a, b) => a - b)
          return (
            <div key={key} className="p-4">
              <label htmlFor={`rule-${key}`} className="text-sm font-medium text-neutral-900">
                {t(`rules.${key}.label`)}
              </label>
              <p id={`rule-${key}-hint`} className="text-sm text-neutral-600">
                {t(`rules.${key}.hint`)}
              </p>
              <select
                id={`rule-${key}`}
                aria-describedby={`rule-${key}-hint`}
                value={values[key]}
                onChange={(event) => {
                  setValues((current) => ({ ...current, [key]: Number(event.target.value) }))
                  setJustSaved(false)
                }}
                className={inputClass}
              >
                {choices.map((value) => (
                  <option key={value} value={value}>
                    {optionLabel(value, unit)}
                  </option>
                ))}
              </select>
            </div>
          )
        })}
      </div>

      <p className="px-1 text-sm text-neutral-600">{t('rules.barberExempt')}</p>

      {justSaved && !dirty && (
        <p role="status" className="rounded-lg bg-green-100 px-4 py-3 text-sm font-medium text-green-800">
          {t('rules.saved')}
        </p>
      )}
      {update.isError && <ErrorMessage error={update.error} />}

      <button
        type="submit"
        disabled={!dirty || update.isPending}
        className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
      >
        {update.isPending ? t('onboarding.saving') : t('manage.save')}
      </button>
    </form>
  )
}
