import { describe, expect, it } from 'vitest'
import { getErrorCode } from './errors'

describe('getErrorCode', () => {
  it('recognises codes raised by the database', () => {
    expect(getErrorCode({ message: 'SLOT_UNAVAILABLE', code: 'P0001' })).toBe('SLOT_UNAVAILABLE')
    expect(getErrorCode(new Error('CUSTOMER_BLOCKED'))).toBe('CUSTOMER_BLOCKED')
  })

  it('falls back to generic for anything else', () => {
    expect(getErrorCode(new Error('fetch failed'))).toBe('generic')
    expect(getErrorCode('SLOT_UNAVAILABLE')).toBe('generic')
    expect(getErrorCode(null)).toBe('generic')
  })
})
