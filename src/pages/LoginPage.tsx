import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { supabase } from '../lib/supabase'
import { isDemo, useDemoSignIn } from '../shared/demo'
import { useShopSettings } from '../shared/settings'
import { LanguageSwitcher } from '../components/LanguageSwitcher'
import { GoogleIcon } from '../components/GoogleIcon'
import { ErrorMessage } from '../components/ErrorMessage'

export function LoginPage() {
  const { t } = useTranslation()
  const shopName = useShopSettings().data?.shop_name ?? t('app.name')
  const [redirecting, setRedirecting] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const accountDeleted = useSearchParams()[0].get('deleted') === '1'

  const signIn = async () => {
    setError(null)
    setRedirecting(true)
    const result = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (result.error) {
      setRedirecting(false)
      setError(result.error)
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-neutral-100 px-4 py-16">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900">{shopName}</h1>
          <p className="mt-2 text-neutral-600">{t('auth.tagline')}</p>
        </div>

        {accountDeleted && (
          <p role="status" className="mb-4 rounded-lg bg-green-100 px-4 py-3 text-center text-sm font-medium text-green-800">
            {t('account.deleted')}
          </p>
        )}

        {isDemo ? (
          <DemoSignIn />
        ) : (
          <div className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
            <button
              type="button"
              onClick={signIn}
              disabled={redirecting}
              className="flex w-full items-center justify-center gap-3 rounded-lg border border-neutral-300 bg-white px-4 py-3 font-medium text-neutral-900 hover:bg-neutral-50 disabled:cursor-wait disabled:opacity-60"
            >
              <GoogleIcon className="size-5" />
              {redirecting ? t('auth.redirecting') : t('auth.signInWithGoogle')}
            </button>
            {error !== null && <ErrorMessage error={error} className="text-center" />}
            <p className="text-center text-sm text-neutral-500">{t('auth.phoneNote')}</p>
          </div>
        )}

        <p className="mt-6 text-center text-sm">
          <Link to="/privacy" className="text-neutral-600 underline underline-offset-2 hover:text-neutral-900">
            {t('privacy.title')}
          </Link>
        </p>
      </div>
    </main>
  )
}

function DemoSignIn() {
  const { t } = useTranslation()
  const signIn = useDemoSignIn()

  return (
    <div className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200">
      <button
        type="button"
        onClick={() => signIn.mutate()}
        disabled={signIn.isPending}
        className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:cursor-wait disabled:opacity-60"
      >
        {signIn.isPending ? t('demo.starting') : t('demo.start')}
      </button>
      {signIn.isError && <ErrorMessage error={signIn.error} className="text-center" />}
      <p className="text-center text-sm text-neutral-500">{t('demo.startNote')}</p>
    </div>
  )
}
