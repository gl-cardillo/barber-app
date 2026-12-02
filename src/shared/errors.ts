export const ERROR_CODES = [
  'NOT_AUTHENTICATED',
  'PHONE_REQUIRED',
  'SERVICE_UNAVAILABLE',
  'SLOT_UNAVAILABLE',
  'TOO_MANY_BOOKINGS',
  'BOOKING_NOT_FOUND',
  'BOOKING_NOT_ACTIVE',
  'TOO_LATE_TO_CHANGE',
  'NOT_AUTHORIZED',
  'GUEST_NAME_REQUIRED',
  'BOOKING_NOT_STARTED',
  'SERVICE_IN_USE',
  'HOURS_INVALID',
  'HOURS_OVERLAP',
  'CUSTOMER_BLOCKED',
  'CUSTOMER_NOT_FOUND',
] as const

export type ErrorCode = (typeof ERROR_CODES)[number] | 'generic'

export function getErrorCode(error: unknown): ErrorCode {
  const message =
    typeof error === 'object' && error !== null && 'message' in error ? String(error.message) : ''
  return ERROR_CODES.find((code) => code === message) ?? 'generic'
}
