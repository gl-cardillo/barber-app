import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSession } from '../shared/auth'
import { useShopSettings } from '../shared/settings'
import { ChevronIcon } from '../components/ChevronIcon'
import { LanguageSwitcher } from '../components/LanguageSwitcher'

export function PrivacyPage() {
  const { t } = useTranslation()
  const { session } = useSession()
  const settings = useShopSettings().data
  const shop = settings?.shop_name ?? t('app.name')
  const contact = [settings?.shop_address, settings?.shop_phone].filter(Boolean).join(' · ')
  const sections = t('privacy.sections', { returnObjects: true, shop }) as { title: string; body: string }[]

  return (
    <main className="min-h-screen bg-neutral-100 px-4 py-6">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between gap-3">
          <Link
            to={session ? '/' : '/login'}
            className="-ml-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-neutral-600 hover:bg-neutral-200/60"
          >
            <ChevronIcon direction="left" className="size-4" />
            {t('booking.back')}
          </Link>
          <LanguageSwitcher />
        </div>

        <article className="mt-4 rounded-xl bg-white p-6 ring-1 ring-neutral-200">
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">{t('privacy.title')}</h1>
          <p className="mt-1 text-sm text-neutral-500">{t('privacy.updated')}</p>

          <section className="mt-6">
            <h2 className="font-semibold text-neutral-900">{t('privacy.controllerTitle')}</h2>
            <p className="mt-1 text-neutral-700">
              {shop}
              {contact && <span className="block">{contact}</span>}
            </p>
          </section>

          {sections.map((section) => (
            <section key={section.title} className="mt-6">
              <h2 className="font-semibold text-neutral-900">{section.title}</h2>
              <p className="mt-1 whitespace-pre-line text-neutral-700">{section.body}</p>
            </section>
          ))}
        </article>
      </div>
    </main>
  )
}
