import { Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AppHeader } from '../components/AppHeader'
import { SkipLink } from '../components/SkipLink'
import { TabNav } from '../components/TabNav'
import { useAgendaRealtime } from '../shared/realtime'

export function BarberLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  useAgendaRealtime()

  const manageActive = pathname.startsWith('/barber/manage')
  const tabs = [
    { to: '/barber', label: t('agenda.title'), active: !manageActive },
    { to: '/barber/manage', label: t('manage.title'), active: manageActive },
  ]

  return (
    <div className="min-h-screen bg-neutral-100">
      <SkipLink />
      <AppHeader badge={t('roles.barber')} maxWidth="max-w-4xl" />
      <TabNav tabs={tabs} maxWidth="max-w-4xl" />
      <main id="main" className="mx-auto max-w-4xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
