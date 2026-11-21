import { createBrowserRouter, Navigate } from 'react-router-dom'
import { PublicOnly, RequireOnboarded, RequireRole, RequireSession, RoleRedirect } from './routes/guards'
import { CustomerLayout } from './layouts/CustomerLayout'
import { BarberLayout } from './layouts/BarberLayout'
import { LoginPage } from './pages/LoginPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { CustomerHomePage } from './pages/customer/CustomerHomePage'
import { ChooseServicePage } from './pages/customer/ChooseServicePage'
import { ChooseSlotPage } from './pages/customer/ChooseSlotPage'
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
            children: [
              {
                element: <CustomerLayout />,
                children: [
                  { path: '/app', element: <CustomerHomePage /> },
                  { path: '/app/book', element: <ChooseServicePage /> },
                  { path: '/app/book/:serviceId', element: <ChooseSlotPage /> },
                ],
              },
            ],
          },
          {
            element: <RequireRole role="barber" />,
            children: [
              {
                element: <BarberLayout />,
                children: [{ path: '/barber', element: <BarberHomePage /> }],
              },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
