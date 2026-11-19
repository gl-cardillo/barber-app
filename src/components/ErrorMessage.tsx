import { useTranslation } from 'react-i18next'
import { getErrorCode } from '../shared/errors'

export function ErrorMessage({ error, className = '' }: { error: unknown; className?: string }) {
  const { t } = useTranslation()

  return (
    <p role="alert" className={`text-sm text-red-700 ${className}`}>
      {t(`errors.${getErrorCode(error)}`)}
    </p>
  )
}
