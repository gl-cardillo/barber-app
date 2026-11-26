import { Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AppHeader } from '../components/AppHeader'
import { useAgendaRealtime } from '../shared/realtime'

export function BarberLayout() {
  const { t } = useTranslation()
  useAgendaRealtime()

  return (
    <div className="min-h-screen bg-neutral-100">
      <AppHeader badge={t('roles.barber')} maxWidth="max-w-4xl" />
      <main className="mx-auto max-w-4xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
