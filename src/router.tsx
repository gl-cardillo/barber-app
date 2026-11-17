import { createBrowserRouter, Navigate } from 'react-router-dom'
import { LoginPage } from './pages/LoginPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { CustomerHomePage } from './pages/customer/CustomerHomePage'
import { BarberHomePage } from './pages/barber/BarberHomePage'

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/login" replace /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/onboarding', element: <OnboardingPage /> },
  { path: '/app', element: <CustomerHomePage /> },
  { path: '/barber', element: <BarberHomePage /> },
  { path: '*', element: <Navigate to="/" replace /> },
])
