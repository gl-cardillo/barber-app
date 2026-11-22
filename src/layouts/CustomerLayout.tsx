import { Link, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AppHeader } from '../components/AppHeader'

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
  ]

  return (
    <div className="min-h-screen bg-neutral-100">
      <AppHeader maxWidth="max-w-lg" />
      <nav className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-lg px-4">
          {tabs.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={tab.active ? 'page' : undefined}
              className={`-mb-px flex-1 border-b-2 py-3 text-center text-sm font-medium ${
                tab.active
                  ? 'border-neutral-900 text-neutral-900'
                  : 'border-transparent text-neutral-500 hover:text-neutral-800'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-lg px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
