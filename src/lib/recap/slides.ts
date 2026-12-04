import type { Badge } from '@/lib/badges'
import { MONTH_NAMES } from '@/lib/constants'
import type { EmojiName } from '@/lib/emoji'
import {
  countryName,
  formatDayRange,
  groupTrips,
  tripName,
  type DayMap,
} from '@/lib/trips'
import { dayOfYear, daysInYear } from '@/lib/video'
import type { CountryDays } from '@/lib/world-map'
import { summarizeYear } from '@/lib/year-summary'

export interface RecapBadge {
  id: string
  emoji: EmojiName
  name: string
}

export type RecapSlide =
  | { id: 'intro'; year: number; countries: string[] }
  | { id: 'countries'; year: number; countries: string[] }
  | {
      id: 'days'
      year: number
      days: number
      yearLength: number
      awayDays: number[]
    }
  | {
      id: 'top-country'
      year: number
      code: string
      days: number
      trips: number
    }
  | {
      id: 'busiest-month'
      year: number
      month: number
      days: number
      months: number[]
    }
  | {
      id: 'longest-trip'
      year: number
      days: number
      start: string
      end: string
      countries: string[]
    }
  | { id: 'new-countries'; year: number; countries: string[] }
  | {
      id: 'map'
      year: number
      countries: CountryDays[]
      continents: number
    }
  | { id: 'badges'; year: number; badges: RecapBadge[] }
  | {
      id: 'outro'
      year: number
      countries: number
      days: number
      trips: number
    }

export type RecapSlideId = RecapSlide['id']

export function buildRecapSlides(
  dayMap: DayMap,
  year: number,
  badges: Badge[] | null
): RecapSlide[] {
  const summary = summarizeYear(dayMap, groupTrips(dayMap), year)
  if (summary.days === 0) return []

  const prefix = `${year}-`
  const codes = summary.countries.map((c) => c.code)
  const awayDays = [...dayMap.keys()]
    .filter((key) => key.startsWith(prefix))
    .map(dayOfYear)
  const hasEarlierTrips = [...dayMap.keys()].some((key) => key < prefix)
  const activeMonths = summary.months.filter((days) => days > 0).length
  const busiest = summary.months.indexOf(Math.max(...summary.months))
  const top = summary.countries[0]
  const longest = summary.longestTrip
  const yearBadges = (badges ?? [])
    .filter((badge) => badge.earnedOn?.startsWith(prefix))
    .sort((a, b) => a.earnedOn!.localeCompare(b.earnedOn!))

  const slides: RecapSlide[] = [
    { id: 'intro', year, countries: codes },
    { id: 'countries', year, countries: codes },
    {
      id: 'days',
      year,
      days: summary.days,
      yearLength: daysInYear(year),
      awayDays,
    },
  ]

  if (summary.countries.length > 1) {
    slides.push({
      id: 'top-country',
      year,
      code: top.code,
      days: top.days,
      trips: summary.trips.filter((trip) => trip.countries.includes(top.code))
        .length,
    })
  }

  if (activeMonths > 1) {
    slides.push({
      id: 'busiest-month',
      year,
      month: busiest,
      days: summary.months[busiest],
      months: summary.months,
    })
  }

  if (longest && summary.trips.length > 1) {
    slides.push({
      id: 'longest-trip',
      year,
      days: longest.days.length,
      start: longest.start,
      end: longest.end,
      countries: longest.countries,
    })
  }

  if (hasEarlierTrips && summary.newCountries.length > 0) {
    slides.push({ id: 'new-countries', year, countries: summary.newCountries })
  }

  slides.push({
    id: 'map',
    year,
    countries: summary.countries,
    continents: summary.continents.length,
  })

  if (yearBadges.length > 0) {
    slides.push({
      id: 'badges',
      year,
      badges: yearBadges.map(({ id, emoji, name }) => ({ id, emoji, name })),
    })
  }

  slides.push({
    id: 'outro',
    year,
    countries: summary.countries.length,
    days: summary.days,
    trips: summary.trips.length,
  })

  return slides
}

export function recapFlagCodes(slides: RecapSlide[]): string[] {
  const codes = new Set<string>()
  for (const slide of slides) {
    if ('countries' in slide && Array.isArray(slide.countries)) {
      for (const entry of slide.countries) {
        codes.add(typeof entry === 'string' ? entry : entry.code)
      }
    }
  }
  return [...codes]
}

export function recapClipFilename(slide: RecapSlide, index: number) {
  const number = String(index + 1).padStart(2, '0')
  return `yearly-${slide.year}-recap-${number}-${slide.id}`
}

export function plural(count: number, one: string, many: string) {
  return count === 1 ? one : many
}

export function percentOfYear(days: number, yearLength: number) {
  const percent = (days / yearLength) * 100
  if (percent < 1) return 'less than 1% of the year'
  return `${Math.round(percent)}% of the year`
}

function count(value: number, one: string, many: string) {
  return `${value} ${plural(value, one, many)}`
}

function names(codes: string[]) {
  return codes.map(countryName).join(', ')
}

export function describeRecapSlide(slide: RecapSlide): string {
  switch (slide.id) {
    case 'intro':
      return `My ${slide.year} in travel.`
    case 'countries':
      return `${count(slide.countries.length, 'country', 'countries')}: ${names(slide.countries)}.`
    case 'days':
      return `${count(slide.days, 'day abroad', 'days abroad')}, ${percentOfYear(slide.days, slide.yearLength)}.`
    case 'top-country':
      return `Most days in ${countryName(slide.code)}: ${count(slide.days, 'day', 'days')} over ${count(slide.trips, 'trip', 'trips')}.`
    case 'busiest-month':
      return `Busiest month: ${MONTH_NAMES[slide.month]}, ${count(slide.days, 'day', 'days')} away.`
    case 'longest-trip':
      return `Longest trip: ${count(slide.days, 'day', 'days')}, ${tripName({ start: slide.start, end: slide.end, days: [], countries: slide.countries })}, ${formatDayRange(slide.start, slide.end)}.`
    case 'new-countries':
      return `First time in ${count(slide.countries.length, 'country', 'countries')}: ${names(slide.countries)}.`
    case 'map':
      return `On the map: ${count(slide.continents, 'continent', 'continents')}.`
    case 'badges':
      return `${count(slide.badges.length, 'new badge', 'new badges')}: ${slide.badges.map((badge) => badge.name).join(', ')}.`
    case 'outro':
      return `That's my ${slide.year}: ${count(slide.countries, 'country', 'countries')}, ${count(slide.days, 'day abroad', 'days abroad')}, ${count(slide.trips, 'trip', 'trips')}.`
  }
}

const TEASER_PARTS: [RecapSlideId, string][] = [
  ['days', 'days abroad'],
  ['top-country', 'top country'],
  ['busiest-month', 'busiest month'],
  ['longest-trip', 'longest trip'],
  ['map', 'map'],
]

export function teaserContents(slides: RecapSlide[]): string {
  const ids = new Set(slides.map((slide) => slide.id))
  const parts = TEASER_PARTS.filter(([id]) => ids.has(id))
    .slice(0, 4)
    .map(([, part]) => part)
  if (parts.length < 2) return parts.join('')
  return `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`
}
