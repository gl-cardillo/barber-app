import type { ReactNode } from 'react'
import { SupabaseContext, type Client } from './supabase'

export function SupabaseProvider({ client, children }: { client: Client; children: ReactNode }) {
  return <SupabaseContext.Provider value={client}>{children}</SupabaseContext.Provider>
}
