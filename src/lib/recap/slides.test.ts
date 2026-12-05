import { computeBadges } from '@/lib/badges'
import { toDayMap, type DayMap } from '@/lib/trips'
import { describe, expect, it } from 'vitest'
import { slideTheme } from './assets'
import { readRecapParam, recapSignInHref } from './link'
import {
  buildRecapSlides,
  describeRecapSlide,
  percentOfYear,
  recapClipFilename,
  recapFlagCodes,
  teaserContents,
  type RecapSlide,
} from './slides'

function trips(...ranges: [string, string, string][]): DayMap {
  const days: [string, string[]][] = []
  for (const [code, from, to] of ranges) {
    for (
      let day = new Date(`${from}T00:00:00Z`);
      day <= new Date(`${to}T00:00:00Z`);
      day = new Date(day.getTime() + 86_400_000)
    ) {
      days.push([day.toISOString().slice(0, 10), [code]])
    }
  }
  return toDayMap(days)
}

function find<Id extends RecapSlide['id']>(slides: RecapSlide[], id: Id) {
  return slides.find((slide) => slide.id === id) as
    | Extract<RecapSlide, { id: Id }>
    | undefined
}

const busyYear = trips(
  ['ES', '2025-06-01', '2025-06-05'],
  ['ES', '2026-01-03', '2026-01-08'],
  ['FR', '2026-03-10', '2026-03-14'],
  ['IT', '2026-03-15', '2026-03-20'],
  ['JP', '2026-05-01', '2026-05-14'],
  ['ES', '2026-08-01', '2026-08-04']
)

describe('buildRecapSlides', () => {
  it('returns nothing for a year without trips', () => {
    expect(buildRecapSlides(busyYear, 2024, null)).toEqual([])
  })

  it('builds the slides in order, from the intro to the outro', () => {
    const slides = buildRecapSlides(busyYear, 2026, null)
    expect(slides.map((slide) => slide.id)).toEqual([
      'intro',
      'countries',
      'days',
      'top-country',
      'busiest-month',
      'longest-trip',
      'new-countries',
      'map',
      'outro',
    ])
  })

  it('counts the year and nothing outside it', () => {
    const slides = buildRecapSlides(busyYear, 2026, null)
    expect(find(slides, 'days')).toMatchObject({ days: 35, yearLength: 365 })
    expect(find(slides, 'days')?.awayDays).toContain(2)
    expect(find(slides, 'outro')).toMatchObject({
      countries: 4,
      days: 35,
      trips: 4,
    })
    expect(find(slides, 'top-country')).toMatchObject({
      code: 'JP',
      days: 14,
      trips: 1,
    })
    expect(find(slides, 'busiest-month')).toMatchObject({ month: 4, days: 14 })
    expect(find(slides, 'longest-trip')).toMatchObject({
      days: 14,
      countries: ['JP'],
    })
    expect(find(slides, 'map')).toMatchObject({ continents: 2 })
  })

  it('lists only countries never visited before as new', () => {
    const slides = buildRecapSlides(busyYear, 2026, null)
    expect(find(slides, 'new-countries')?.countries).toEqual(['JP', 'IT', 'FR'])
  })

  it('leaves out new countries when there are no earlier trips to compare with', () => {
    const firstYear = trips(
      ['FR', '2026-03-10', '2026-03-14'],
      ['IT', '2026-05-15', '2026-05-20']
    )
    const ids = buildRecapSlides(firstYear, 2026, null).map((s) => s.id)
    expect(ids).not.toContain('new-countries')
    expect(ids).toContain('top-country')
  })

  it('skips slides that would say nothing for a single short trip', () => {
    const ids = buildRecapSlides(
      trips(['PT', '2026-04-05', '2026-04-09']),
      2026,
      null
    ).map((slide) => slide.id)
    expect(ids).toEqual(['intro', 'countries', 'days', 'map', 'outro'])
  })

  it('shows the badges earned that year, oldest first', () => {
    const badges = computeBadges(busyYear, '2026-12-05')
    const slide = find(buildRecapSlides(busyYear, 2026, badges), 'badges')
    const earnedIn2026 = badges.filter((b) => b.earnedOn?.startsWith('2026-'))
    expect(slide?.badges).toHaveLength(earnedIn2026.length)
    expect(slide?.badges.map((badge) => badge.id)).not.toContain('first-trip')
    expect(slide?.badges[0]).toEqual({
      id: expect.any(String),
      emoji: expect.any(String),
      name: expect.any(String),
    })
  })

  it('leaves out the badges slide without badges', () => {
    const ids = buildRecapSlides(busyYear, 2026, null).map((s) => s.id)
    expect(ids).not.toContain('badges')
  })
})

describe('recap helpers', () => {
  const slides = buildRecapSlides(busyYear, 2026, null)

  it('collects every flag the slides draw', () => {
    expect(recapFlagCodes(slides).sort()).toEqual(['ES', 'FR', 'IT', 'JP'])
  })

  it('names each clip by year, position and slide', () => {
    expect(recapClipFilename(slides[3], 3)).toBe(
      'yearly-2026-recap-04-top-country'
    )
  })

  it('describes each slide for screen readers', () => {
    expect(describeRecapSlide(find(slides, 'countries')!)).toBe(
      '4 countries: Japan, Spain, Italy, France.'
    )
    expect(describeRecapSlide(find(slides, 'outro')!)).toBe(
      "That's my 2026: 4 countries, 35 days abroad, 4 trips."
    )
  })

  it('sums up what the teaser hides', () => {
    expect(teaserContents(slides)).toBe(
      'days abroad, top country, busiest month and longest trip'
    )
    expect(teaserContents(slides.filter((s) => s.id !== 'top-country'))).toBe(
      'days abroad, busiest month, longest trip and map'
    )
  })

  it('rounds the share of the year', () => {
    expect(percentOfYear(87, 365)).toBe('24% of the year')
    expect(percentOfYear(2, 365)).toBe('less than 1% of the year')
  })
})

describe('slideTheme', () => {
  it('alternates from the first slide', () => {
    expect([0, 1, 2, 3].map((i) => slideTheme(i, 'dark'))).toEqual([
      'dark',
      'light',
      'dark',
      'light',
    ])
    expect(slideTheme(0, 'light')).toBe('light')
    expect(slideTheme(1, 'light')).toBe('dark')
  })
})

describe('recap links', () => {
  it('returns to the recap after signing in', () => {
    expect(recapSignInHref(2026)).toBe('/sign-in?next=%2Fcreate%3Frecap%3D2026')
  })

  it('reads only a four-digit year', () => {
    expect(readRecapParam('?recap=2026')).toBe(2026)
    expect(readRecapParam('?recap=abc')).toBeNull()
    expect(readRecapParam('?recap=20261')).toBeNull()
    expect(readRecapParam('')).toBeNull()
  })
})
