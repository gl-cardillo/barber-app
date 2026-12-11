import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSignOut } from '../shared/auth'
import { useShopSettings } from '../shared/settings'
import { isDemo } from '../shared/demo'
import { DemoBanner } from './DemoBanner'
import { LanguageSwitcher } from './LanguageSwitcher'

export function AppHeader({ badge, maxWidth }: { badge?: string; maxWidth: string }) {
  const { t } = useTranslation()
  const shopName = useShopSettings().data?.shop_name ?? t('app.name')
  const signOut = useSignOut()
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <header className="border-b border-neutral-200 bg-white">
      {isDemo && <DemoBanner />}
      <div className={`mx-auto flex h-14 items-center justify-between gap-3 px-4 ${maxWidth}`}>
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-lg font-semibold tracking-tight text-neutral-900">{shopName}</span>
          {badge && (
            <span className="hidden shrink-0 rounded-md bg-neutral-900 px-2 py-0.5 text-xs font-medium text-white min-[400px]:inline">
              {badge}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-60"
          >
            {t('auth.signOut')}
          </button>
        </div>
      </div>
    </header>
  )
}
