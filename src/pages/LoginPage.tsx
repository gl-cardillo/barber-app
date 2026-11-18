import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { supabase } from '../lib/supabase'
import { useSession, useSignOut } from '../shared/auth'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { GoogleIcon } from '../components/GoogleIcon'

export function LoginPage() {
  const { t } = useTranslation()
  const { session, loading } = useSession()
  const signOut = useSignOut()
  const [redirecting, setRedirecting] = useState(false)
  const [failed, setFailed] = useState(false)

  const signIn = async () => {
    setFailed(false)
    setRedirecting(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) {
      setRedirecting(false)
      setFailed(true)
    }
  }

  if (loading) return null

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-neutral-100 px-4 py-16">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900">{t('app.name')}</h1>
          <p className="mt-2 text-neutral-600">{t('auth.tagline')}</p>
        </div>

        <div className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
          {session ? (
            <>
              <p className="text-center text-neutral-600">
                {t('auth.signedInAs')} <strong className="text-neutral-900">{session.user.email}</strong>
              </p>
              <button
                type="button"
                onClick={signOut}
                className="w-full rounded-lg border border-neutral-300 px-4 py-3 font-medium hover:bg-neutral-50"
              >
                {t('auth.signOut')}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={signIn}
                disabled={redirecting}
                className="flex w-full items-center justify-center gap-3 rounded-lg border border-neutral-300 bg-white px-4 py-3 font-medium text-neutral-900 hover:bg-neutral-50 disabled:cursor-wait disabled:opacity-60"
              >
                <GoogleIcon className="size-5" />
                {redirecting ? t('auth.redirecting') : t('auth.signInWithGoogle')}
              </button>
              {failed && (
                <p role="alert" className="text-center text-sm text-red-700">
                  {t('errors.generic')}
                </p>
              )}
              <p className="text-center text-sm text-neutral-500">{t('auth.phoneNote')}</p>
            </>
          )}
        </div>
      </div>
    </main>
  )
}
