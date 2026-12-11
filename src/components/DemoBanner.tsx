import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useDemoSwitchRole } from '../shared/demo'
import { useProfile } from '../shared/profile'
import { ErrorMessage } from './ErrorMessage'

export function DemoBanner() {
  const { t } = useTranslation()
  const role = useProfile().data?.role
  const switchRole = useDemoSwitchRole()
  const navigate = useNavigate()

  if (!role) return null
  const other = role === 'barber' ? 'customer' : 'barber'

  return (
    <div className="bg-amber-100 text-amber-900">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2 text-sm">
        <p>
          <span className="font-semibold">{t('demo.label')}</span> · {t('demo.viewingAs', { role: t(`roles.${role}`) })}
        </p>
        <button
          type="button"
          onClick={() => switchRole.mutate(other, { onSuccess: () => navigate('/', { replace: true }) })}
          disabled={switchRole.isPending}
          className="rounded-md bg-amber-900 px-3 py-1 font-medium text-white hover:bg-amber-800 disabled:opacity-60"
        >
          {other === 'barber' ? t('demo.switchToBarber') : t('demo.switchToCustomer')}
        </button>
        {switchRole.isError && <ErrorMessage error={switchRole.error} className="w-full" />}
      </div>
    </div>
  )
}
