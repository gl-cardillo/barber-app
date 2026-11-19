import { useTranslation } from 'react-i18next'

export function BarberHomePage() {
  const { t } = useTranslation()

  return <h1 className="text-2xl font-semibold text-neutral-900">{t('barber.title')}</h1>
}
