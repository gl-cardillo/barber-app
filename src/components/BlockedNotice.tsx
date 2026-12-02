import { useTranslation } from 'react-i18next'
import { useShopSettings } from '../shared/settings'

export function BlockedNotice() {
  const { t } = useTranslation()
  const phone = useShopSettings().data?.shop_phone

  return (
    <div className="rounded-xl bg-white p-6 text-center ring-1 ring-neutral-200">
      <p className="text-neutral-700">{t('customers.blockedNotice')}</p>
      {phone && (
        <a
          href={`tel:${phone}`}
          className="mt-4 inline-block rounded-lg bg-neutral-900 px-4 py-2.5 font-medium text-white hover:bg-neutral-700"
        >
          {t('bookings.callShop')}
        </a>
      )}
    </div>
  )
}
