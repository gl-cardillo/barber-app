import { Navigate, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSession } from '../shared/auth'
import { isProfileComplete, useProfile } from '../shared/profile'
import type { Enums } from '../shared/database.types'
import { homePath } from './paths'

export function PublicOnly() {
  const { session, loading } = useSession()
  if (loading) return null
  return session ? <Navigate to="/" replace /> : <Outlet />
}

export function RequireSession() {
  const { session, loading } = useSession()
  if (loading) return null
  return session ? <Outlet /> : <Navigate to="/login" replace />
}

export function RequireOnboarded() {
  const { t } = useTranslation()
  const profile = useProfile()

  if (profile.isError) {
    return <p role="alert" className="p-4 text-center text-red-700">{t('errors.generic')}</p>
  }
  if (!profile.data) return null
  return isProfileComplete(profile.data) ? <Outlet /> : <Navigate to="/onboarding" replace />
}

export function RequireRole({ role }: { role: Enums<'user_role'> }) {
  const profile = useProfile()
  if (!profile.data) return null
  return profile.data.role === role ? <Outlet /> : <Navigate to={homePath(profile.data.role)} replace />
}

export function RoleRedirect() {
  const profile = useProfile()
  if (!profile.data) return null
  return <Navigate to={homePath(profile.data.role)} replace />
}
