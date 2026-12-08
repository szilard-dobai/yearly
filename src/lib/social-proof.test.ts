// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  formatAtLeast,
  formatAverageRating,
  getSocialProof,
  NO_SOCIAL_PROOF,
} from './social-proof'

const feedback = { aggregate: vi.fn() }
const tracking = { aggregate: vi.fn(), countDocuments: vi.fn() }

vi.mock('@/lib/mongodb', () => ({
  getFeedbackCollection: () => Promise.resolve(feedback),
  getTrackingCollection: () => Promise.resolve(tracking),
}))

function rows<T>(value: T[]) {
  return { toArray: () => Promise.resolve(value) }
}

function mockData({
  rating = { average: 4.8, count: 17, devices: 16 },
  downloads = 2188,
  downloadDevices = 979,
  calendars = 1588,
}: {
  rating?: { average: number; count: number; devices: number } | null
  downloads?: number
  downloadDevices?: number
  calendars?: number
} = {}) {
  feedback.aggregate.mockReturnValue(rows(rating ? [rating] : []))
  tracking.countDocuments.mockResolvedValue(downloads)
  tracking.aggregate.mockImplementation(
    (pipeline: { $match?: { type?: string } }[]) => {
      const devices =
        pipeline[0].$match?.type === 'image_download_click'
          ? downloadDevices
          : calendars
      return rows(devices > 0 ? [{ devices }] : [])
    }
  )
}

describe('formatAtLeast', () => {
  it.each([
    [2188, '2,100+'],
    [1588, '1,500+'],
    [979, '970+'],
    [100, '100+'],
    [17, '17+'],
    [10, '10+'],
    [12345, '12,000+'],
  ])('rounds %i down to %s', (value, expected) => {
    expect(formatAtLeast(value)).toBe(expected)
  })
})

describe('formatAverageRating', () => {
  it.each([
    [5, '5.0'],
    [4.96, '4.9'],
    [4.3, '4.3'],
    [4.25, '4.2'],
  ])('shows %f as %s without rounding up', (value, expected) => {
    expect(formatAverageRating(value)).toBe(expected)
  })
})

describe('getSocialProof', () => {
  beforeEach(() => {
    vi.stubEnv('MONGODB_URI', 'mongodb://localhost')
    vi.stubEnv('MONGODB_DB', 'yearly-test')
    mockData()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('returns the rating, downloads and calendars', async () => {
    await expect(getSocialProof()).resolves.toEqual({
      rating: { average: 4.8, count: 17 },
      downloads: 2188,
      calendars: 1588,
    })
  })

  it('counts calendars from trips that were added', async () => {
    await getSocialProof()

    expect(tracking.aggregate).toHaveBeenCalledWith(
      expect.arrayContaining([
        {
          $match: { type: 'visit_add_attempt', 'metadata.success': true },
        },
      ])
    )
  })

  it('leaves out totals that cover fewer than 10 people', async () => {
    mockData({
      rating: { average: 5, count: 12, devices: 9 },
      downloads: 40,
      downloadDevices: 9,
      calendars: 9,
    })

    await expect(getSocialProof()).resolves.toEqual(NO_SOCIAL_PROOF)
  })

  it('shows totals that cover exactly 10 people', async () => {
    mockData({
      rating: { average: 5, count: 10, devices: 10 },
      downloads: 25,
      downloadDevices: 10,
      calendars: 10,
    })

    await expect(getSocialProof()).resolves.toEqual({
      rating: { average: 5, count: 10 },
      downloads: 25,
      calendars: 10,
    })
  })

  it('has no rating when nobody has rated', async () => {
    mockData({ rating: null })

    const proof = await getSocialProof()

    expect(proof.rating).toBeNull()
    expect(proof.downloads).toBe(2188)
  })

  it('skips the database when it is not configured', async () => {
    vi.stubEnv('MONGODB_URI', '')

    await expect(getSocialProof()).resolves.toEqual(NO_SOCIAL_PROOF)
    expect(feedback.aggregate).not.toHaveBeenCalled()
  })

  it('returns nothing and logs when a query fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    tracking.countDocuments.mockRejectedValue(new Error('down'))

    await expect(getSocialProof()).resolves.toEqual(NO_SOCIAL_PROOF)
    expect(error).toHaveBeenCalledWith(
      'Failed to load social proof:',
      expect.any(Error)
    )
  })

  it('gives up after 5 seconds', async () => {
    vi.useFakeTimers()
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    tracking.countDocuments.mockReturnValue(new Promise(() => {}))

    const proof = getSocialProof()
    await vi.advanceTimersByTimeAsync(5000)

    await expect(proof).resolves.toEqual(NO_SOCIAL_PROOF)
    expect(error).toHaveBeenCalled()
  })
})
