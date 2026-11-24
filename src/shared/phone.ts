export const DEFAULT_COUNTRY_CODE = '+39'

export function normalizePhone(input: string): string | null {
  let value = input.replace(/[\s\-().]/g, '')
  if (value.startsWith('00')) value = `+${value.slice(2)}`
  if (!value.startsWith('+')) value = `${DEFAULT_COUNTRY_CODE}${value}`
  return /^\+\d{8,15}$/.test(value) ? value : null
}

export const whatsAppUrl = (phone: string) =>
  `https://wa.me/${(normalizePhone(phone) ?? phone).replace(/\D/g, '')}`
