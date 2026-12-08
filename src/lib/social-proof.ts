import { getFeedbackCollection, getTrackingCollection } from '@/lib/mongodb'

export const MIN_PEOPLE_FOR_TOTALS = 10
const QUERY_TIMEOUT_MS = 5000

export interface SocialProof {
  rating: { average: number; count: number } | null
  downloads: number | null
  calendars: number | null
}

export const NO_SOCIAL_PROOF: SocialProof = {
  rating: null,
  downloads: null,
  calendars: null,
}

const IMAGE_DOWNLOADS = { type: 'image_download_click' }
const TRIPS_ADDED = { type: 'visit_add_attempt', 'metadata.success': true }

export function formatAtLeast(value: number): string {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(value)) - 1)
  return `${(Math.floor(value / step) * step).toLocaleString('en-US')}+`
}

export function formatAverageRating(average: number): string {
  return (Math.floor(average * 10 + 1e-9) / 10).toFixed(1)
}

async function countDevices(
  collection: Awaited<ReturnType<typeof getTrackingCollection>>,
  filter: Record<string, unknown>
): Promise<number> {
  const [row] = await collection
    .aggregate<{
      devices: number
    }>([
      { $match: filter },
      { $group: { _id: '$deviceId' } },
      { $count: 'devices' },
    ])
    .toArray()
  return row?.devices ?? 0
}

async function loadSocialProof(): Promise<SocialProof> {
  const [feedback, tracking] = await Promise.all([
    getFeedbackCollection(),
    getTrackingCollection(),
  ])

  const [ratings, downloads, downloadDevices, calendars] = await Promise.all([
    feedback
      .aggregate<{ average: number; count: number; devices: number }>([
        { $match: { rating: { $ne: null } } },
        {
          $group: {
            _id: null,
            average: { $avg: '$rating' },
            count: { $sum: 1 },
            devices: { $addToSet: '$deviceId' },
          },
        },
        {
          $project: {
            _id: 0,
            average: 1,
            count: 1,
            devices: { $size: '$devices' },
          },
        },
      ])
      .toArray(),
    tracking.countDocuments(IMAGE_DOWNLOADS),
    countDevices(tracking, IMAGE_DOWNLOADS),
    countDevices(tracking, TRIPS_ADDED),
  ])

  const [rating] = ratings
  return {
    rating:
      rating && rating.devices >= MIN_PEOPLE_FOR_TOTALS
        ? { average: rating.average, count: rating.count }
        : null,
    downloads: downloadDevices >= MIN_PEOPLE_FOR_TOTALS ? downloads : null,
    calendars: calendars >= MIN_PEOPLE_FOR_TOTALS ? calendars : null,
  }
}

export async function getSocialProof(): Promise<SocialProof> {
  if (!process.env.MONGODB_URI || !process.env.MONGODB_DB) {
    return NO_SOCIAL_PROOF
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      loadSocialProof(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Social proof query timed out')),
          QUERY_TIMEOUT_MS
        )
      }),
    ])
  } catch (error) {
    console.error('Failed to load social proof:', error)
    return NO_SOCIAL_PROOF
  } finally {
    clearTimeout(timer)
  }
}
