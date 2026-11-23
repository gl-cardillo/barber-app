import type { DisplayStatus } from '../shared/bookingStatus'

export const statusStyles: Record<DisplayStatus, string> = {
  upcoming: 'bg-green-100 text-green-800',
  completed: 'bg-neutral-100 text-neutral-700',
  no_show: 'bg-amber-100 text-amber-800',
  cancelled_by_customer: 'bg-neutral-100 text-neutral-700',
  cancelled_by_barber: 'bg-red-100 text-red-800',
}
