export const formatPrice = (cents: number, language: string | undefined) =>
  new Intl.NumberFormat(language === 'en' ? 'en-IE' : 'it-IT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100)

export const priceInput = (cents: number | null, language: string | undefined) => {
  if (cents === null) return ''
  const value = cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2)
  return language === 'en' ? value : value.replace('.', ',')
}

// empty means no price, null means the input is not a valid amount
export function parsePrice(input: string): number | undefined | null {
  const value = input.trim().replace(',', '.')
  if (!value) return undefined
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(value)) return null
  return Math.round(Number(value) * 100)
}
