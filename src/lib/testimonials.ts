import type { FeedbackTag } from '@/lib/feedback/types'

export const QUOTES_ALLOWED_FROM = '2026-11-15'

interface TestimonialBase {
  rating: number
  sentOn: string
  country: string
}

export type Testimonial = TestimonialBase &
  ({ quote: string; tags?: never } | { quote?: never; tags: FeedbackTag[] })

export const TESTIMONIALS: readonly Testimonial[] = [
  {
    quote:
      'I want to add my past 15 years of travel starting around 2011. It would be great to reminisce all of those years and see the countries I visited through your lovely calendar.',
    rating: 5,
    sentOn: '2026-12-04',
    country: 'PH',
  },
  {
    quote: 'I love this tool, great job!',
    rating: 5,
    sentOn: '2026-12-03',
    country: 'PT',
  },
  {
    tags: ['design', 'stats', 'easy_to_use', 'sharing'],
    rating: 5,
    sentOn: '2026-11-27',
    country: 'SG',
  },
  {
    tags: ['design', 'stats', 'easy_to_use'],
    rating: 5,
    sentOn: '2026-11-26',
    country: 'NO',
  },
]

export function formatSentOn(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
