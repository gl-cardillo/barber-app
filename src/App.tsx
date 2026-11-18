import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { supabase } from './lib/supabase'
import { queryClient } from './lib/queryClient'
import { SupabaseProvider } from './shared/SupabaseProvider'
import { AuthProvider } from './shared/AuthProvider'
import { router } from './router'

function App() {
  return (
    <SupabaseProvider client={supabase}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </QueryClientProvider>
    </SupabaseProvider>
  )
}

export default App
