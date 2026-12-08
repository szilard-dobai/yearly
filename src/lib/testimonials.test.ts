import { describe, expect, it } from 'vitest'
import { getCountryByCode } from '@/lib/countries'
import { HIGH_RATING_TAGS } from '@/lib/feedback/types'
import { formatSentOn, QUOTES_ALLOWED_FROM, TESTIMONIALS } from './testimonials'

describe('TESTIMONIALS', () => {
  it.each(TESTIMONIALS)(
    'shows feedback sent once /privacy said it may be shown ($sentOn)',
    ({ sentOn }) => {
      expect(sentOn >= QUOTES_ALLOWED_FROM).toBe(true)
    }
  )

  it.each(TESTIMONIALS)(
    'has no contact details or links ($sentOn)',
    ({ quote }) => {
      expect(quote ?? '').not.toMatch(/@|https?:|www\.|\+?\d[\d\s-]{6,}/)
    }
  )

  it.each(TESTIMONIALS)(
    'has a whole-star rating of 4 or 5 ($sentOn)',
    ({ rating }) => {
      expect([4, 5]).toContain(rating)
    }
  )

  it.each(TESTIMONIALS)(
    'shows only topics offered for a high rating ($sentOn)',
    ({ tags }) => {
      for (const tag of tags ?? []) {
        expect(HIGH_RATING_TAGS).toContain(tag)
      }
    }
  )

  it.each(TESTIMONIALS)(
    'has a country with a flag ($sentOn)',
    ({ country }) => {
      expect(getCountryByCode(country)).toBeDefined()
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
