import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useDeleteTimeOff, type TimeOff } from '../../shared/timeOff'
import { addDaysToKey, dateLocale, dayKeyOf, dayStartIso, formatDateTime, formatTime, type DayKey } from '../../shared/time'
import { ErrorMessage } from '../../components/ErrorMessage'
import { useConfirm } from '../../components/useConfirm'

export function TimeOffRow({ block, day, timeZone }: { block: TimeOff; day: DayKey; timeZone: string }) {
  const { t, i18n } = useTranslation()
  const locale = dateLocale(i18n.resolvedLanguage)

  const allDay =
    Date.parse(block.starts_at) <= Date.parse(dayStartIso(day, timeZone)) &&
    Date.parse(block.ends_at) >= Date.parse(dayStartIso(addDaysToKey(day, 1), timeZone))
  const label = (iso: string) =>
    dayKeyOf(iso, timeZone) === day ? formatTime(iso, timeZone, locale) : formatDateTime(iso, 'd MMM HH:mm', timeZone, locale)

  return (
    <TimeOffCard
      block={block}
      when={
        <div className="w-14 shrink-0 text-sm tabular-nums text-neutral-700">
          {allDay ? (
            <p className="font-semibold">{t('timeOff.allDay')}</p>
          ) : (
            <>
              <p className="font-semibold">{label(block.starts_at)}</p>
              <p className="text-neutral-600">{label(block.ends_at)}</p>
            </>
          )}
        </div>
      }
    />
  )
}

export function TimeOffCard({ block, when, title }: { block: TimeOff; when?: ReactNode; title?: ReactNode }) {
  const { t } = useTranslation()
  const deleteTimeOff = useDeleteTimeOff()
  const { confirming, open, close, triggerRef, firstRef, titleId } = useConfirm()

  return (
    <div className="rounded-xl bg-neutral-100 px-4 py-3 ring-1 ring-neutral-200 ring-inset">
      <div className="flex gap-4">
        {when}
        <div className="min-w-0 flex-1">
          <p className="font-medium text-neutral-700">{title ?? t('timeOff.blocked')}</p>
          {block.reason && <p className="truncate text-sm text-neutral-600">{block.reason}</p>}
        </div>
        {!confirming && (
          <button
            type="button"
            ref={triggerRef}
            onClick={open}
            className="h-fit shrink-0 text-sm font-medium text-neutral-600 underline underline-offset-2 hover:text-neutral-900"
          >
            {t('timeOff.remove')}
          </button>
        )}
      </div>

      {confirming && (
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          <span id={titleId} className="mr-auto text-sm text-neutral-700">{t('timeOff.removeConfirm')}</span>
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
            disabled={deleteTimeOff.isPending}
            onClick={() => deleteTimeOff.mutate(block.id)}
            className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-60"
          >
            {t('timeOff.removeYes')}
          </button>
        </div>
      )}
      {deleteTimeOff.isError && (
        <div className="mt-3">
          <ErrorMessage error={deleteTimeOff.error} />
        </div>
      )}
    </div>
  )
}
