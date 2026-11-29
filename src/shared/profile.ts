import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables, TablesUpdate } from './database.types'
import { useSession } from './auth'
import { useSupabase } from './supabase'

export type Profile = Tables<'profiles'>
export type ProfileUpdate = Pick<TablesUpdate<'profiles'>, 'full_name' | 'phone'>

export const isProfileComplete = (profile: Profile) => !!profile.phone?.trim()

export const profileKey =(userId: string | undefined) => ['profile', userId] as const

export function useProfile() {
  const supabase = useSupabase()
  const { session } = useSession()
  const userId = session?.user.id

  return useQuery({
    queryKey: profileKey(userId),
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) throw new Error('NOT_AUTHENTICATED')
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()
      if (error) throw error
      return data
    },
  })
}

export function useUpdateProfile() {
  const supabase = useSupabase()
  const queryClient = useQueryClient()
  const { session } = useSession()
  const userId = session?.user.id

  return useMutation({
    mutationFn: async (values: ProfileUpdate) => {
      if (!userId) throw new Error('NOT_AUTHENTICATED')
      const { data, error } = await supabase
        .from('profiles')
        .update(values)
        .eq('id', userId)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKey(profile.id), profile)
    },
  })
}

export function useDeleteAccount() {
  const supabase = useSupabase()

  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('delete_my_account')
      if (error) throw error
      await supabase.auth.signOut({ scope: 'local' })
      window.location.replace('/login?deleted=1')
    },
  })
}
