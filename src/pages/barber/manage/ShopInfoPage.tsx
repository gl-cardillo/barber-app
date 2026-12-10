import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { normalizePhone } from '../../../shared/phone'
import { useShopSettings, useUpdateSettings, type ShopSettings } from '../../../shared/settings'
import { BookingStepHeader } from '../../../components/BookingStepHeader'
import { ErrorMessage } from '../../../components/ErrorMessage'
import { inputClass } from '../bookingForm'
import { LoadingBlock } from '../../../components/LoadingBlock'

export function ShopInfoPage() {
  const { t } = useTranslation()
  const settings = useShopSettings()

  return (
    <>
      <BookingStepHeader title={t('shopInfo.title')} backTo="/barber/manage" />
      {settings.error ? (
        <ErrorMessage error={settings.error} />
      ) : !settings.data ? (
        <LoadingBlock className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
      ) : (
        <ShopInfoForm settings={settings.data} />
      )}
    </>
  )
}

function ShopInfoForm({ settings }: { settings: ShopSettings }) {
  const { t } = useTranslation()
  const update = useUpdateSettings()
  const [name, setName] = useState(settings.shop_name)
  const [address, setAddress] = useState(settings.shop_address ?? '')
  const [phone, setPhone] = useState(settings.shop_phone ?? '')
  const [justSaved, setJustSaved] = useState(false)

  const values = {
    shop_name: name.trim(),
    shop_address: address.trim() || null,
    shop_phone: phone.trim() ? normalizePhone(phone) : null,
  }
  const phoneInvalid = !!phone.trim() && values.shop_phone === null
  const valid = !!values.shop_name && !phoneInvalid
  const dirty =
    values.shop_name !== settings.shop_name ||
    values.shop_address !== settings.shop_address ||
    values.shop_phone !== settings.shop_phone

  const edit = (setter: (value: string) => void) => (value: string) => {
    setter(value)
    setJustSaved(false)
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (!valid) return
        update.mutate(values, {
          onSuccess: (saved) => {
            setPhone(saved.shop_phone ?? '')
            setJustSaved(true)
          },
        })
      }}
    >
      <div className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
        <div>
          <label htmlFor="shop-name" className="text-sm font-medium text-neutral-700">
            {t('shopInfo.name')}
          </label>
          <input
            id="shop-name"
            required
            maxLength={80}
            value={name}
            onChange={(event) => edit(setName)(event.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="shop-address" className="text-sm font-medium text-neutral-700">
            {t('shopInfo.address')}
          </label>
          <textarea
            id="shop-address"
            rows={2}
            maxLength={200}
            value={address}
            onChange={(event) => edit(setAddress)(event.target.value)}
            placeholder={t('shopInfo.addressPlaceholder')}
            aria-describedby="shop-address-hint"
            className={inputClass}
          />
          <p id="shop-address-hint" className="mt-1 text-sm text-neutral-600">
            {t('shopInfo.addressHint')}
          </p>
        </div>

        <div>
          <label htmlFor="shop-phone" className="text-sm font-medium text-neutral-700">
            {t('shopInfo.phone')}
          </label>
          <input
            id="shop-phone"
            type="tel"
            maxLength={30}
            value={phone}
            onChange={(event) => edit(setPhone)(event.target.value)}
            aria-invalid={phoneInvalid}
            aria-describedby={phoneInvalid ? 'shop-phone-error' : 'shop-phone-hint'}
            className={inputClass}
          />
          {phoneInvalid ? (
            <p id="shop-phone-error" className="mt-1 text-sm text-red-700">
              {t('onboarding.phoneInvalid')}
            </p>
          ) : (
            <p id="shop-phone-hint" className="mt-1 text-sm text-neutral-600">
              {t('shopInfo.phoneHint')}
            </p>
          )}
        </div>
      </div>

      <p className="px-1 text-sm text-neutral-600">{t('shopInfo.visibleHint')}</p>

      {justSaved && !dirty && (
        <p role="status" className="rounded-lg bg-green-100 px-4 py-3 text-sm font-medium text-green-800">
          {t('shopInfo.saved')}
        </p>
      )}
      {update.isError && <ErrorMessage error={update.error} />}

      <button
        type="submit"
        disabled={!valid || !dirty || update.isPending}
        className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
      >
        {update.isPending ? t('onboarding.saving') : t('manage.save')}
      </button>
    </form>
  )
}
