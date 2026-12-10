import { useTranslation } from 'react-i18next'

export function LoadingBlock({ className }: { className: string }) {
  const { t } = useTranslation()

  return (
    <div role="status" className={className}>
      <span className="sr-only">{t('app.loading')}</span>
    </div>
  )
}
