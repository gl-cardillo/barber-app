import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useProfile, useUpdateProfile, type Profile } from '../shared/profile'
import { normalizePhone } from '../shared/phone'
import { homePath } from '../routes/paths'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { ErrorMessage } from '../components/ErrorMessage'

export function OnboardingPage() {
  const profile = useProfile()

  if (!profile.data) return null

  return <OnboardingForm profile={profile.data} />
}

function OnboardingForm({ profile }: { profile: Profile }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const updateProfile = useUpdateProfile()
  const [fullName, setFullName] = useState(profile.full_name ?? '')
  const [phone, setPhone] = useState(profile.phone ?? '')
  const [nameError, setNameError] = useState(false)
  const [phoneError, setPhoneError] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const name = fullName.trim()
    const normalizedPhone = normalizePhone(phone)
    setNameError(name.length < 2)
    setPhoneError(!normalizedPhone)
    if (name.length < 2 || !normalizedPhone) return

    updateProfile.mutate(
      { full_name: name, phone: normalizedPhone },
      { onSuccess: (saved) => navigate(homePath(saved.role), { replace: true }) },
    )
  }

  const inputClass = (invalid: boolean) =>
    `mt-1 block w-full rounded-lg border px-3 py-3 text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900 ${
      invalid ? 'border-red-600' : 'border-neutral-300'
    }`

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-neutral-100 px-4 py-16">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900">{t('onboarding.title')}</h1>
          <p className="mt-2 text-neutral-600">{t('onboarding.subtitle')}</p>
        </div>

        <form
          onSubmit={submit}
          noValidate
          className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200"
        >
          <label className="block">
            <span className="text-sm font-medium text-neutral-700">{t('onboarding.nameLabel')}</span>
            <input
              type="text"
              name="name"
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              aria-invalid={nameError}
              aria-describedby={nameError ? 'onboarding-name-error' : undefined}
              className={inputClass(nameError)}
            />
            {nameError && <span id="onboarding-name-error" className="mt-1 block text-sm text-red-700">{t('onboarding.nameInvalid')}</span>}
          </label>

          <label className="block">
            <span className="text-sm font-medium text-neutral-700">{t('onboarding.phoneLabel')}</span>
            <input
              type="tel"
              name="phone"
              autoComplete="tel"
              inputMode="tel"
              placeholder="333 123 4567"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              aria-invalid={phoneError}
              aria-describedby="onboarding-phone-hint"
              className={inputClass(phoneError)}
            />
            <span id="onboarding-phone-hint" className={`mt-1 block text-sm ${phoneError ? 'text-red-700' : 'text-neutral-600'}`}>
              {phoneError ? t('onboarding.phoneInvalid') : t('onboarding.phoneHint')}
            </span>
          </label>

          {updateProfile.isError && <ErrorMessage error={updateProfile.error} />}

          <button
            type="submit"
            disabled={updateProfile.isPending}
            className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:cursor-wait disabled:opacity-60"
          >
            {updateProfile.isPending ? t('onboarding.saving') : t('onboarding.submit')}
          </button>
        </form>
      </div>
    </main>
  )
}
