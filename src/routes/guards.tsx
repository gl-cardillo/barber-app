import { Navigate, Outlet } from 'react-router-dom'
import { useSession } from '../shared/auth'
import { isProfileComplete, useProfile, useSyncProfileLanguage } from '../shared/profile'
import type { Enums } from '../shared/database.types'
import { ErrorMessage } from '../components/ErrorMessage'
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
  const profile = useProfile()
  useSyncProfileLanguage(profile.data)

  if (profile.isError) return <ErrorMessage error={profile.error} className="p-4 text-center" />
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
