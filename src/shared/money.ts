export const formatPrice = (cents: number, language: string | undefined) =>
  new Intl.NumberFormat(language === 'en' ? 'en-IE' : 'it-IT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100)
