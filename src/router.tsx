import { createBrowserRouter, Navigate } from 'react-router-dom'
import { PublicOnly, RequireOnboarded, RequireRole, RequireSession, RoleRedirect } from './routes/guards'
import { CustomerLayout } from './layouts/CustomerLayout'
import { BarberLayout } from './layouts/BarberLayout'
import { LoginPage } from './pages/LoginPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { CustomerHomePage } from './pages/customer/CustomerHomePage'
import { MyBookingsPage } from './pages/customer/MyBookingsPage'
import { RescheduleBookingPage } from './pages/customer/RescheduleBookingPage'
import { ChooseServicePage } from './pages/customer/ChooseServicePage'
import { ChooseSlotPage } from './pages/customer/ChooseSlotPage'
import { ConfirmBookingPage } from './pages/customer/ConfirmBookingPage'
import { BookingSuccessPage } from './pages/customer/BookingSuccessPage'
import { BarberHomePage } from './pages/barber/BarberHomePage'
import { BarberBookingPage } from './pages/barber/BarberBookingPage'
import { MoveBookingPage } from './pages/barber/MoveBookingPage'
import { NewBookingPage } from './pages/barber/NewBookingPage'
import { NewTimeOffPage } from './pages/barber/NewTimeOffPage'
import { ManagePage } from './pages/barber/manage/ManagePage'
import { ServicesPage } from './pages/barber/manage/ServicesPage'
import { ServiceFormPage } from './pages/barber/manage/ServiceFormPage'
import { WorkingHoursPage } from './pages/barber/manage/WorkingHoursPage'
import { TimeOffPage } from './pages/barber/manage/TimeOffPage'
import { RulesPage } from './pages/barber/manage/RulesPage'
import { ShopInfoPage } from './pages/barber/manage/ShopInfoPage'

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
                  { path: '/app/bookings', element: <MyBookingsPage /> },
                  { path: '/app/bookings/:bookingId/reschedule', element: <RescheduleBookingPage /> },
                  { path: '/app/book', element: <ChooseServicePage /> },
                  { path: '/app/book/success', element: <BookingSuccessPage /> },
                  { path: '/app/book/:serviceId', element: <ChooseSlotPage /> },
                  { path: '/app/book/:serviceId/confirm', element: <ConfirmBookingPage /> },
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
                  { path: '/barber', element: <BarberHomePage /> },
                  { path: '/barber/bookings/new', element: <NewBookingPage /> },
                  { path: '/barber/bookings/:bookingId', element: <BarberBookingPage /> },
                  { path: '/barber/bookings/:bookingId/move', element: <MoveBookingPage /> },
                  { path: '/barber/time-off/new', element: <NewTimeOffPage /> },
                  { path: '/barber/manage', element: <ManagePage /> },
                  { path: '/barber/manage/services', element: <ServicesPage /> },
                  { path: '/barber/manage/services/new', element: <ServiceFormPage /> },
                  { path: '/barber/manage/services/:serviceId', element: <ServiceFormPage /> },
                  { path: '/barber/manage/hours', element: <WorkingHoursPage /> },
                  { path: '/barber/manage/time-off', element: <TimeOffPage /> },
                  { path: '/barber/manage/rules', element: <RulesPage /> },
                  { path: '/barber/manage/shop', element: <ShopInfoPage /> },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
