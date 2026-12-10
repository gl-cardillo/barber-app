import { Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AppHeader } from '../components/AppHeader'
import { SkipLink } from '../components/SkipLink'
import { TabNav } from '../components/TabNav'

export function CustomerLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  const tabs = [
    {
      to: '/app',
      label: t('nav.book'),
      active: pathname === '/app' || pathname === '/app/book' || pathname.startsWith('/app/book/'),
    },
    { to: '/app/bookings', label: t('nav.myBookings'), active: pathname.startsWith('/app/bookings') },
    { to: '/app/account', label: t('nav.account'), active: pathname === '/app/account' },
  ]

  return (
    <div className="min-h-screen bg-neutral-100">
      <SkipLink />
      <AppHeader maxWidth="max-w-lg" />
      <TabNav tabs={tabs} maxWidth="max-w-lg" />
      <main id="main" className="mx-auto max-w-lg px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
