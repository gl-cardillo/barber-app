import { useTranslation } from 'react-i18next'
import { whatsAppUrl } from '../shared/phone'

export function ContactCard({ phone, email }: { phone: string | null; email: string | null | undefined }) {
  const { t } = useTranslation()

  return (
    <section className="rounded-xl bg-white p-4 ring-1 ring-neutral-200">
      <h2 className="text-sm font-medium text-neutral-500">{t('agenda.contact')}</h2>
      {phone ? (
        <>
          <p className="mt-1 text-lg font-medium text-neutral-900 tabular-nums">{phone}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a
              href={`tel:${phone}`}
              className="rounded-lg bg-neutral-900 px-4 py-2.5 text-center font-medium text-white hover:bg-neutral-700"
            >
              {t('agenda.call')}
            </a>
            <a
              href={whatsAppUrl(phone)}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-neutral-300 px-4 py-2.5 text-center font-medium text-neutral-900 hover:bg-neutral-50"
            >
              {t('agenda.whatsApp')}
            </a>
          </div>
        </>
      ) : (
        <p className="mt-1 text-neutral-600">{t('agenda.noPhone')}</p>
      )}
      {email && (
        <a href={`mailto:${email}`} className="mt-3 block truncate text-sm text-neutral-600 underline underline-offset-2">
          {email}
        </a>
      )}
    </section>
  )
}
