import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronIcon } from '../../../components/ChevronIcon'

export function ManagePage() {
  const { t } = useTranslation()

  const sections = [
    { to: '/barber/manage/stats', title: t('stats.title'), text: t('stats.text') },
    { to: '/barber/manage/customers', title: t('customers.title'), text: t('customers.text') },
    { to: '/barber/manage/services', title: t('manage.services'), text: t('manage.servicesText') },
    { to: '/barber/manage/hours', title: t('manage.hours'), text: t('manage.hoursText') },
    { to: '/barber/manage/time-off', title: t('manage.timeOff'), text: t('manage.timeOffText') },
    { to: '/barber/manage/rules', title: t('rules.title'), text: t('rules.text') },
    { to: '/barber/manage/shop', title: t('shopInfo.title'), text: t('shopInfo.text') },
    { to: '/barber/manage/notifications', title: t('notifications.title'), text: t('notifications.text') },
  ]

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">{t('manage.title')}</h1>
      <ul className="mt-6 space-y-2">
        {sections.map((section) => (
          <li key={section.to}>
            <Link
              to={section.to}
              className="flex items-center gap-4 rounded-xl bg-white px-4 py-3 ring-1 ring-neutral-200 hover:ring-neutral-400"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium text-neutral-900">{section.title}</p>
                <p className="text-sm text-neutral-600">{section.text}</p>
              </div>
              <ChevronIcon className="size-5 shrink-0 text-neutral-400" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
