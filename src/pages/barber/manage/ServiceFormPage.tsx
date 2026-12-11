import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { parsePrice, priceInput } from '../../../shared/money'
import { useAllServices, useDeleteService, useSaveService, type Service } from '../../../shared/services'
import { BookingStepHeader } from '../../../components/BookingStepHeader'
import { ErrorMessage } from '../../../components/ErrorMessage'
import { useConfirm } from '../../../components/useConfirm'
import { inputClass } from '../bookingForm'
import { LoadingBlock } from '../../../components/LoadingBlock'

const listPath = '/barber/manage/services'

export function ServiceFormPage() {
  const { t } = useTranslation()
  const { serviceId } = useParams()
  const services = useAllServices()

  if (services.error) return <ErrorMessage error={services.error} />
  if (!services.data) {
    return <LoadingBlock className="h-64 animate-pulse rounded-xl bg-white ring-1 ring-neutral-200" />
  }

  const isNew = serviceId === undefined
  const service = services.data.find((row) => row.id === serviceId)
  if (!isNew && !service) return <BookingStepHeader title={t('errors.SERVICE_UNAVAILABLE')} backTo={listPath} />

  const nextSortOrder = Math.max(0, ...services.data.map((row) => row.sort_order)) + 1
  return <ServiceForm key={serviceId ?? 'new'} service={service} nextSortOrder={nextSortOrder} />
}

function ServiceForm({ service, nextSortOrder }: { service?: Service; nextSortOrder: number }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const save = useSaveService()

  const [name, setName] = useState(service?.name ?? '')
  const [description, setDescription] = useState(service?.description ?? '')
  const [duration, setDuration] = useState(String(service?.duration_minutes ?? 30))
  const [price, setPrice] = useState(priceInput(service?.price_cents ?? null, i18n.resolvedLanguage))
  const [active, setActive] = useState(service?.active ?? true)

  const durationMinutes = Number(duration)
  const durationValid = Number.isInteger(durationMinutes) && durationMinutes >= 5 && durationMinutes <= 480
  const priceCents = parsePrice(price)
  const valid = !!name.trim() && durationValid && priceCents !== null

  return (
    <>
      <BookingStepHeader title={service ? service.name : t('manage.newService')} backTo={listPath} />

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!valid) return
          save.mutate(
            {
              id: service?.id,
              sortOrder: nextSortOrder,
              values: {
                name: name.trim(),
                description: description.trim() || null,
                duration_minutes: durationMinutes,
                price_cents: priceCents ?? null,
                active,
              },
            },
            { onSuccess: () => navigate(listPath, { replace: true }) },
          )
        }}
      >
        <div className="space-y-4 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
          <div>
            <label htmlFor="service-name" className="text-sm font-medium text-neutral-700">
              {t('manage.serviceName')}
            </label>
            <input
              id="service-name"
              required
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="service-description" className="text-sm font-medium text-neutral-700">
              {t('manage.serviceDescription')}
            </label>
            <textarea
              id="service-description"
              rows={2}
              maxLength={300}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="service-duration" className="text-sm font-medium text-neutral-700">
                {t('manage.duration')}
              </label>
              <input
                id="service-duration"
                type="number"
                inputMode="numeric"
                required
                min={5}
                max={480}
                step={5}
                value={duration}
                onChange={(event) => setDuration(event.target.value)}
                aria-invalid={!durationValid}
                aria-describedby={durationValid ? undefined : 'service-duration-error'}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="service-price" className="text-sm font-medium text-neutral-700">
                {t('manage.price')}
              </label>
              <input
                id="service-price"
                inputMode="decimal"
                placeholder={t('manage.pricePlaceholder')}
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                aria-invalid={priceCents === null}
                aria-describedby={priceCents === null ? 'service-price-error' : undefined}
                className={inputClass}
              />
            </div>
          </div>
          {!durationValid && <p id="service-duration-error" className="text-sm text-red-700">{t('manage.durationInvalid')}</p>}
          {priceCents === null && (
            <p id="service-price-error" className="text-sm text-red-700">
              {t('manage.priceInvalid')}
            </p>
          )}

          <label className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={active}
              onChange={(event) => setActive(event.target.checked)}
              className="mt-0.5 size-4 accent-neutral-900"
            />
            <span>
              <span className="block text-sm font-medium text-neutral-700">{t('manage.visible')}</span>
              <span className="block text-sm text-neutral-600">{t('manage.visibleHint')}</span>
            </span>
          </label>
        </div>

        {service && service.duration_minutes !== durationMinutes && durationValid && (
          <p className="px-1 text-sm text-neutral-600">{t('manage.durationChangeHint')}</p>
        )}

        {save.isError && <ErrorMessage error={save.error} />}

        <button
          type="submit"
          disabled={!valid || save.isPending}
          className="w-full rounded-lg bg-neutral-900 px-4 py-3 font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
        >
          {save.isPending ? t('onboarding.saving') : t('manage.save')}
        </button>
      </form>

      {service && <DeleteService service={service} />}
    </>
  )
}

function DeleteService({ service }: { service: Service }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const remove = useDeleteService()
  const { confirming, open, close, triggerRef, firstRef, titleId } = useConfirm()

  return (
    <div className="mt-8 border-t border-neutral-200 pt-6">
      {!confirming ? (
        <button
          type="button"
          ref={triggerRef}
          onClick={open}
          className="text-sm font-medium text-red-700 underline underline-offset-2 hover:text-red-900"
        >
          {t('manage.deleteService')}
        </button>
      ) : (
        <div className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-neutral-200">
          <p id={titleId} className="text-sm text-neutral-700">{t('manage.deleteConfirm', { name: service.name })}</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              ref={firstRef}
              aria-describedby={titleId}
              onClick={close}
              className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 ring-1 ring-neutral-200 hover:ring-neutral-400"
            >
              {t('bookings.keep')}
            </button>
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() => remove.mutate(service.id, { onSuccess: () => navigate(listPath, { replace: true }) })}
              className="rounded-lg bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
            >
              {t('manage.deleteYes')}
            </button>
          </div>
          {remove.isError && <ErrorMessage error={remove.error} />}
        </div>
      )}
    </div>
  )
}
