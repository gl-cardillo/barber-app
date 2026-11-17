import { useTranslation } from 'react-i18next'

export function CustomerHomePage() {
  const { t } = useTranslation()

  return (
    <main className="min-h-screen bg-neutral-100 p-4">
      <h1 className="text-2xl font-semibold">{t('customer.title')}</h1>
    </main>
  )
}
