import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useProfile, useUpdateProfile, type Profile } from '../../../shared/profile'
import { BookingStepHeader } from '../../../components/BookingStepHeader'
import { ErrorMessage } from '../../../components/ErrorMessage'
import { inputClass } from '../bookingForm'
import { LoadingBlock } from '../../../components/LoadingBlock'

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export function NotificationsPage() {
  const { t } = useTranslation()
  const profile = useProfile()

  return (
    <>
      <BookingStepHeader title={t('notifications.title')} backTo="/barber/manage" />
      {profile.error ? (
        <ErrorMessage error={profile.error} />
      ) : !profile.data ? (
        <LoadingBlock className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
      ) : (
        <NotificationsForm profile={profile.data} />
      )}
    </>
  )
}

function NotificationsForm({ profile }: { profile: Profile }) {
  const { t } = useTranslation()
  const update = useUpdateProfile()
  const [enabled, setEnabled] = useState(profile.email_notifications)
  const [address, setAddress] = useState(profile.notification_email ?? '')
  const [justSaved, setJustSaved] = useState(false)

  const values = { email_notifications: enabled, notification_email: address.trim() || null }
  const addressInvalid = !!values.notification_email && !emailPattern.test(values.notification_email)
  const noRecipient = enabled && !values.notification_email && !profile.email
  const dirty =
    values.email_notifications !== profile.email_notifications ||
    values.notification_email !== profile.notification_email

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (addressInvalid) return
        update.mutate(values, { onSuccess: () => setJustSaved(true) })
      }}
    >
      <div className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => {
              setEnabled(event.target.checked)
              setJustSaved(false)
            }}
            className="mt-1 size-4 accent-neutral-900"
          />
          <span>
            <span className="block font-medium text-neutral-900">{t('notifications.alerts')}</span>
            <span className="block text-sm text-neutral-600">{t('notifications.alertsText')}</span>
          </span>
        </label>

        <div>
          <label htmlFor="notify-email" className="text-sm font-medium text-neutral-700">
            {t('notifications.address')}
          </label>
          <input
            id="notify-email"
            type="email"
            autoComplete="email"
            maxLength={254}
            value={address}
            disabled={!enabled}
            onChange={(event) => {
              setAddress(event.target.value)
              setJustSaved(false)
            }}
            placeholder={profile.email ?? ''}
            aria-invalid={addressInvalid}
            aria-describedby={addressInvalid ? 'notify-email-error' : 'notify-email-hint'}
            className={`${inputClass} disabled:bg-neutral-100 disabled:text-neutral-600`}
          />
          {addressInvalid ? (
            <p id="notify-email-error" className="mt-1 text-sm text-red-700">
              {t('notifications.addressInvalid')}
            </p>
          ) : (
            <p id="notify-email-hint" className="mt-1 text-sm text-neutral-600">
              {profile.email
                ? t('notifications.addressHint', { email: profile.email })
                : t('notifications.addressHintNoLogin')}
            </p>
          )}
        </div>
      </div>

      <p className="px-1 text-sm text-neutral-600">{t('notifications.customersHint')}</p>

      {noRecipient && (
        <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          {t('notifications.noRecipient')}
        </p>
      )}
      {justSaved && !dirty && (
        <p role="status" className="rounded-lg bg-green-100 px-4 py-3 text-sm font-medium text-green-800">
          {t('notifications.saved')}
        </p>
      )}
      {update.isError && <ErrorMessage error={update.error} />}

      <button
        type="submit"
        disabled={addressInvalid || !dirty || update.isPending}
        className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
      >
        {update.isPending ? t('onboarding.saving') : t('manage.save')}
      </button>
    </form>
  )
}
