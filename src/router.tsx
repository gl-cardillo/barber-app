import { createBrowserRouter, Navigate } from 'react-router-dom'
import { PublicOnly, RequireOnboarded, RequireRole, RequireSession, RoleRedirect } from './routes/guards'
import { LoginPage } from './pages/LoginPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { CustomerHomePage } from './pages/customer/CustomerHomePage'
import { BarberHomePage } from './pages/barber/BarberHomePage'

export const router = createBrowserRouter([
  {
    element: <PublicOnly />,
    children: [{ path: '/login', element: <LoginPage /> }],
  },
  {
    element: <RequireSession />,
    children: [
      { path: '/onboarding', element: <OnboardingPage /> },
      {
        element: <RequireOnboarded />,
        children: [
          { path: '/', element: <RoleRedirect /> },
          {
            element: <RequireRole role="customer" />,
            children: [{ path: '/app', element: <CustomerHomePage /> }],
          },
          {
            element: <RequireRole role="barber" />,
            children: [{ path: '/barber', element: <BarberHomePage /> }],
          },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
