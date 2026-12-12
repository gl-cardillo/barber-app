import { useEffect, useRef } from 'react'
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import type { Tables, TablesUpdate } from './database.types'
import { useSession } from './auth'
import { useSupabase, type Client } from './supabase'

export type Profile = Tables<'profiles'>
export type ProfileUpdate = Pick<
  TablesUpdate<'profiles'>,
  'full_name' | 'phone' | 'email_notifications' | 'language' | 'notification_email'
>

export const isProfileComplete = (profile: Profile) => !!profile.phone?.trim()

export const profileKey = (userId: string | undefined) => ['profile', userId] as const

export const profileQuery = (supabase: Client, userId: string | undefined) =>
  queryOptions({
    queryKey: profileKey(userId),
    enabled: !!userId,
    queryFn: async () => {
      if (!userId) throw new Error('NOT_AUTHENTICATED')
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()
      if (error) throw error
      return data
    },
  })

export function useProfile() {
  const userId = useSession().session?.user.id
  return useQuery(profileQuery(useSupabase(), userId))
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

// emails are written in the language the person last used in the app
export function useSyncProfileLanguage(profile: Profile | undefined) {
  const { i18n } = useTranslation()
  const { mutate } = useUpdateProfile()
  const attempted = useRef<string | null>(null)
  const language = i18n.resolvedLanguage

  useEffect(() => {
    if (!profile || !language || profile.language === language || attempted.current === language) return
    attempted.current = language
    mutate({ language })
  }, [profile, language, mutate])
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
