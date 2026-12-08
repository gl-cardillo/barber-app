import { describe, expect, it } from 'vitest'
import { formatPrice, parsePrice, priceInput } from './money'

describe('parsePrice', () => {
  it('reads euros with a comma or a dot', () => {
    expect(parsePrice('12')).toBe(1200)
    expect(parsePrice('12,5')).toBe(1250)
    expect(parsePrice(' 12.50 ')).toBe(1250)
    expect(parsePrice('0,99')).toBe(99)
  })

  it('treats empty input as no price', () => {
    expect(parsePrice('')).toBeUndefined()
    expect(parsePrice('   ')).toBeUndefined()
  })

  it('rejects anything else', () => {
    expect(parsePrice('abc')).toBeNull()
    expect(parsePrice('-5')).toBeNull()
    expect(parsePrice('1.234')).toBeNull()
    expect(parsePrice('1.234,00')).toBeNull()
    expect(parsePrice('123456')).toBeNull()
  })
})

describe('priceInput', () => {
  it('round-trips through parsePrice', () => {
    for (const cents of [0, 99, 1200, 1250, 99999]) {
      expect(parsePrice(priceInput(cents, 'it'))).toBe(cents)
      expect(parsePrice(priceInput(cents, 'en'))).toBe(cents)
    }
  })

  it('uses the decimal separator of the language', () => {
    expect(priceInput(1250, 'it')).toBe('12,50')
    expect(priceInput(1250, 'en')).toBe('12.50')
    expect(priceInput(1200, 'it')).toBe('12')
    expect(priceInput(null, 'it')).toBe('')
  })
})

describe('formatPrice', () => {
  it('hides cents only on whole amounts', () => {
    expect(formatPrice(1200, 'it')).toMatch(/^12\s€$/)
    expect(formatPrice(1250, 'it')).toMatch(/^12,50\s€$/)
    expect(formatPrice(1250, 'en')).toBe('€12.50')
  })
})
