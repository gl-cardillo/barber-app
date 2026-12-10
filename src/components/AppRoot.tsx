import { Outlet } from 'react-router-dom'
import { useRouteFocus } from './useRouteFocus'

export function AppRoot() {
  useRouteFocus()
  return <Outlet />
}
