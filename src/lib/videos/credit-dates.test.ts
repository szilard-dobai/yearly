import { describe, expect, it } from 'vitest'
import {
  creditExpiresAt,
  isGiftLastDayAllowed,
  lastDayOf,
  utcDay,
} from './credit-dates'

const NOW = new Date('2026-12-01T15:00:00Z')

describe('credit dates', () => {
  it('ends a credit at midnight UTC after its last day, and reads the last day back', () => {
    expect(creditExpiresAt('2027-01-31').toISOString()).toBe(
      '2027-02-01T00:00:00.000Z'
    )
    expect(lastDayOf('2027-02-01T00:00:00.000Z')).toBe('2027-01-31')
  })

  it('gives UTC days counted from a date', () => {
    expect(utcDay(NOW)).toBe('2026-12-01')
    expect(utcDay(NOW, 30)).toBe('2026-12-31')
  })

  it('allows a last day from today up to a year ahead', () => {
    expect(isGiftLastDayAllowed('2026-12-01', NOW)).toBe(true)
    expect(isGiftLastDayAllowed('2027-12-02', NOW)).toBe(true)
    expect(isGiftLastDayAllowed('2026-11-30', NOW)).toBe(false)
    expect(isGiftLastDayAllowed('2027-12-04', NOW)).toBe(false)
    expect(isGiftLastDayAllowed('not-a-day', NOW)).toBe(false)
  })
})
