import { Outlet } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'

export function CustomerLayout() {
  return (
    <div className="min-h-screen bg-neutral-100">
      <AppHeader maxWidth="max-w-lg" />
      <main className="mx-auto max-w-lg px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
