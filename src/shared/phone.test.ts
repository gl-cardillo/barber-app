import { describe, expect, it } from 'vitest'
import { normalizePhone, whatsAppUrl } from './phone'

describe('normalizePhone', () => {
  it('adds the italian prefix to local numbers', () => {
    expect(normalizePhone('333 123 4567')).toBe('+393331234567')
    expect(normalizePhone('02-1234-5678')).toBe('+390212345678')
  })

  it('keeps international numbers', () => {
    expect(normalizePhone('+44 20 7946 0958')).toBe('+442079460958')
    expect(normalizePhone('0044 (20) 7946.0958')).toBe('+442079460958')
  })

  it('rejects numbers that are too short, too long or not numbers', () => {
    expect(normalizePhone('123')).toBeNull()
    expect(normalizePhone('+1234567890123456')).toBeNull()
    expect(normalizePhone('call me')).toBeNull()
    expect(normalizePhone('')).toBeNull()
  })
})

describe('whatsAppUrl', () => {
  it('uses digits only', () => {
    expect(whatsAppUrl('333 123 4567')).toBe('https://wa.me/393331234567')
  })
})
