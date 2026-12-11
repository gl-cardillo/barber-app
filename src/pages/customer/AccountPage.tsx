import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { normalizePhone } from '../../shared/phone'
import { useDeleteAccount, useProfile, useUpdateProfile, type Profile } from '../../shared/profile'
import { ErrorMessage } from '../../components/ErrorMessage'
import { useConfirm } from '../../components/useConfirm'
import { LoadingBlock } from '../../components/LoadingBlock'

const inputClass =
  'mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-neutral-900 focus:border-neutral-900 focus:outline-none'

export function AccountPage() {
  const { t } = useTranslation()
  const profile = useProfile()

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">{t('account.title')}</h1>
      <div className="mt-6">
        {profile.error ? (
          <ErrorMessage error={profile.error} />
        ) : !profile.data ? (
          <LoadingBlock className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
        ) : (
          <>
            <ProfileForm profile={profile.data} />
            {profile.data.email && <EmailPreference profile={profile.data} />}
            <p className="mt-6 px-1 text-sm text-neutral-600">
              <Link to="/privacy" className="font-medium text-neutral-900 underline underline-offset-2">
                {t('privacy.title')}
              </Link>
            </p>
            <DeleteAccount />
          </>
        )}
      </div>
    </>
  )
}

function ProfileForm({ profile }: { profile: Profile }) {
  const { t } = useTranslation()
  const update = useUpdateProfile()
  const [name, setName] = useState(profile.full_name ?? '')
  const [phone, setPhone] = useState(profile.phone ?? '')
  const [justSaved, setJustSaved] = useState(false)

  const normalized = normalizePhone(phone)
  const nameInvalid = name.trim().length < 2
  const dirty = name.trim() !== (profile.full_name ?? '') || normalized !== profile.phone

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (nameInvalid || !normalized) return
        update.mutate(
          { full_name: name.trim(), phone: normalized },
          {
            onSuccess: (saved) => {
              setPhone(saved.phone ?? '')
              setJustSaved(true)
            },
          },
        )
      }}
    >
      <div className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
        {profile.email && (
          <div>
            <p className="text-sm font-medium text-neutral-700">{t('account.email')}</p>
            <p className="mt-1 text-neutral-900">{profile.email}</p>
          </div>
        )}
        <div>
          <label htmlFor="account-name" className="text-sm font-medium text-neutral-700">
            {t('onboarding.nameLabel')}
          </label>
          <input
            id="account-name"
            autoComplete="name"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setJustSaved(false)
            }}
            aria-invalid={nameInvalid}
            aria-describedby={nameInvalid ? 'account-name-error' : undefined}
            className={inputClass}
          />
          {nameInvalid && <p id="account-name-error" className="mt-1 text-sm text-red-700">{t('onboarding.nameInvalid')}</p>}
        </div>
        <div>
          <label htmlFor="account-phone" className="text-sm font-medium text-neutral-700">
            {t('onboarding.phoneLabel')}
          </label>
          <input
            id="account-phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value)
              setJustSaved(false)
            }}
            aria-invalid={!normalized}
            aria-describedby={normalized ? undefined : 'account-phone-error'}
            className={inputClass}
          />
          {!normalized && <p id="account-phone-error" className="mt-1 text-sm text-red-700">{t('onboarding.phoneInvalid')}</p>}
        </div>
      </div>

      {justSaved && !dirty && (
        <p role="status" className="rounded-lg bg-green-100 px-4 py-3 text-sm font-medium text-green-800">
          {t('account.saved')}
        </p>
      )}
      {update.isError && <ErrorMessage error={update.error} />}

      <button
        type="submit"
        disabled={nameInvalid || !normalized || !dirty || update.isPending}
        className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
      >
        {update.isPending ? t('onboarding.saving') : t('manage.save')}
      </button>
    </form>
  )
}

function EmailPreference({ profile }: { profile: Profile }) {
  const { t } = useTranslation()
  const update = useUpdateProfile()
  const checked = update.isPending ? !!update.variables.email_notifications : profile.email_notifications

  return (
    <section className="mt-6 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          disabled={update.isPending}
          onChange={(event) => update.mutate({ email_notifications: event.target.checked })}
          className="mt-1 size-4 accent-neutral-900"
        />
        <span>
          <span className="block font-medium text-neutral-900">{t('account.emails')}</span>
          <span className="block text-sm text-neutral-600">{t('account.emailsText', { email: profile.email })}</span>
        </span>
      </label>
      {update.isError && <ErrorMessage error={update.error} className="mt-2" />}
    </section>
  )
}

function DeleteAccount() {
  const { t } = useTranslation()
  const remove = useDeleteAccount()
  const { confirming, open, close, triggerRef, firstRef, titleId } = useConfirm()

  return (
    <div className="mt-8 border-t border-neutral-200 pt-6">
      {!confirming ? (
        <button
          type="button"
          ref={triggerRef}
          onClick={open}
          className="text-sm font-medium text-red-700 underline underline-offset-2 hover:text-red-900"
        >
          {t('account.delete')}
        </button>
      ) : (
        <div className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
          <p id={titleId} className="font-medium text-neutral-900">{t('account.deleteTitle')}</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
            <li>{t('account.deleteUpcoming')}</li>
            <li>{t('account.deleteData')}</li>
            <li>{t('account.deleteHistory')}</li>
          </ul>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              ref={firstRef}
              aria-describedby={titleId}
              onClick={close}
              className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 ring-1 ring-neutral-200 hover:ring-neutral-400"
            >
              {t('account.keep')}
            </button>
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
              className="rounded-lg bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
            >
              {remove.isPending ? t('account.deleting') : t('account.deleteYes')}
            </button>
          </div>
          {remove.isError && <ErrorMessage error={remove.error} />}
        </div>
      )}
    </div>
  )
}
