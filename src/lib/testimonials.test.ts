import { describe, expect, it } from 'vitest'
import { formatSentOn, QUOTES_ALLOWED_FROM, TESTIMONIALS } from './testimonials'

describe('TESTIMONIALS', () => {
  it.each(TESTIMONIALS)(
    'quotes feedback sent once /privacy said quotes may be shown ($sentOn)',
    ({ sentOn }) => {
      expect(sentOn >= QUOTES_ALLOWED_FROM).toBe(true)
    }
  )

  it.each(TESTIMONIALS)(
    'has no contact details or links ($sentOn)',
    ({ quote }) => {
      expect(quote).not.toMatch(/@|https?:|www\.|\+?\d[\d\s-]{6,}/)
    }
  )

  it.each(TESTIMONIALS)(
    'has a whole-star rating or none ($sentOn)',
    ({ rating }) => {
      expect(rating === null || [1, 2, 3, 4, 5].includes(rating)).toBe(true)
    }
  )

  it('has one testimonial per day, which the list uses as its key', () => {
    const days = TESTIMONIALS.map(({ sentOn }) => sentOn)
    expect(new Set(days).size).toBe(days.length)
  })
})

describe('formatSentOn', () => {
  it('shows the day in US English', () => {
    expect(formatSentOn('2026-12-04')).toBe('Dec 4, 2026')
  })
})
