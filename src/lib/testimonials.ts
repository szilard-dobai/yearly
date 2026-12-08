export const QUOTES_ALLOWED_FROM = '2026-11-15'

export interface Testimonial {
  quote: string
  rating: number | null
  sentOn: string
  change: string
}

export const TESTIMONIALS: readonly Testimonial[] = [
  {
    quote:
      'Can you add more years in the picklist? I want to add my past 15 years of travel starting around 2011. It would be great to reminisce all of those years and see the countries I visited through your lovely calendar.',
    rating: 5,
    sentOn: '2026-12-04',
    change:
      'Yearly now goes back to 2000, so every one of those years can have its own calendar.',
  },
  {
    quote: 'I love this tool, great job!',
    rating: 5,
    sentOn: '2026-12-03',
    change:
      'They also asked for a note on each day and weekday letters above each month. Both are in Yearly now. Notes come with a free account, and the letters are in Settings.',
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
