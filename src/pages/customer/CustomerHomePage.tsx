import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export function CustomerHomePage() {
  const { t } = useTranslation()

  return (
    <>
      <h1 className="text-2xl font-semibold text-neutral-900">{t('customer.title')}</h1>
      <Link
        to="/app/book"
        className="mt-6 block w-full rounded-lg bg-neutral-900 px-4 py-3 text-center font-medium text-white hover:bg-neutral-700"
      >
        {t('customer.book')}
      </Link>
    </>
  )
}
