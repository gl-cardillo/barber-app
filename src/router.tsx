import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { PublicOnly, RequireOnboarded, RequireRole, RequireSession, RoleRedirect } from './routes/guards'
import { CustomerLayout } from './layouts/CustomerLayout'
import { BarberLayout } from './layouts/BarberLayout'
import { LoginPage } from './pages/LoginPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { PageFallback } from './components/PageFallback'
import { AppRoot } from './components/AppRoot'

function page<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return async () => ({ Component: (await load())[name] })
}

export const router = createBrowserRouter([
  {
    element: <AppRoot />,
    hydrateFallbackElement: <PageFallback />,
    children: [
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
                      { path: '/app', lazy: page(() => import('./pages/customer/CustomerHomePage'), 'CustomerHomePage') },
                      { path: '/app/bookings', lazy: page(() => import('./pages/customer/MyBookingsPage'), 'MyBookingsPage') },
                      {
                        path: '/app/bookings/:bookingId/reschedule',
                        lazy: page(() => import('./pages/customer/RescheduleBookingPage'), 'RescheduleBookingPage'),
                      },
                      { path: '/app/account', lazy: page(() => import('./pages/customer/AccountPage'), 'AccountPage') },
                      { path: '/app/book', lazy: page(() => import('./pages/customer/ChooseServicePage'), 'ChooseServicePage') },
                      {
                        path: '/app/book/success',
                        lazy: page(() => import('./pages/customer/BookingSuccessPage'), 'BookingSuccessPage'),
                      },
                      { path: '/app/book/:serviceId', lazy: page(() => import('./pages/customer/ChooseSlotPage'), 'ChooseSlotPage') },
                      {
                        path: '/app/book/:serviceId/confirm',
                        lazy: page(() => import('./pages/customer/ConfirmBookingPage'), 'ConfirmBookingPage'),
                      },
                    ],
                  },
                ],
              },
              {
                element: <RequireRole role="barber" />,
                children: [
                  {
                    element: <BarberLayout />,
                    children: [
                      { path: '/barber', lazy: page(() => import('./pages/barber/BarberHomePage'), 'BarberHomePage') },
                      { path: '/barber/bookings/new', lazy: page(() => import('./pages/barber/NewBookingPage'), 'NewBookingPage') },
                      {
                        path: '/barber/bookings/:bookingId',
                        lazy: page(() => import('./pages/barber/BarberBookingPage'), 'BarberBookingPage'),
                      },
                      {
                        path: '/barber/bookings/:bookingId/move',
                        lazy: page(() => import('./pages/barber/MoveBookingPage'), 'MoveBookingPage'),
                      },
                      { path: '/barber/time-off/new', lazy: page(() => import('./pages/barber/NewTimeOffPage'), 'NewTimeOffPage') },
                      { path: '/barber/manage', lazy: page(() => import('./pages/barber/manage/ManagePage'), 'ManagePage') },
                      {
                        path: '/barber/manage/customers',
                        lazy: page(() => import('./pages/barber/manage/CustomersPage'), 'CustomersPage'),
                      },
                      {
                        path: '/barber/manage/customers/:customerId',
                        lazy: page(() => import('./pages/barber/manage/CustomerPage'), 'CustomerPage'),
                      },
                      {
                        path: '/barber/manage/services',
                        lazy: page(() => import('./pages/barber/manage/ServicesPage'), 'ServicesPage'),
                      },
                      {
                        path: '/barber/manage/services/new',
                        lazy: page(() => import('./pages/barber/manage/ServiceFormPage'), 'ServiceFormPage'),
                      },
                      {
                        path: '/barber/manage/services/:serviceId',
                        lazy: page(() => import('./pages/barber/manage/ServiceFormPage'), 'ServiceFormPage'),
                      },
                      {
                        path: '/barber/manage/hours',
                        lazy: page(() => import('./pages/barber/manage/WorkingHoursPage'), 'WorkingHoursPage'),
                      },
                      {
                        path: '/barber/manage/time-off',
                        lazy: page(() => import('./pages/barber/manage/TimeOffPage'), 'TimeOffPage'),
                      },
                      { path: '/barber/manage/rules', lazy: page(() => import('./pages/barber/manage/RulesPage'), 'RulesPage') },
                      { path: '/barber/manage/shop', lazy: page(() => import('./pages/barber/manage/ShopInfoPage'), 'ShopInfoPage') },
                      {
                        path: '/barber/manage/notifications',
                        lazy: page(() => import('./pages/barber/manage/NotificationsPage'), 'NotificationsPage'),
                      },
                      { path: '/barber/manage/stats', lazy: page(() => import('./pages/barber/manage/StatsPage'), 'StatsPage') },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      { path: '/privacy', lazy: page(() => import('./pages/PrivacyPage'), 'PrivacyPage') },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
