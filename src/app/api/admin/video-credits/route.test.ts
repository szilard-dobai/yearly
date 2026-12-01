// @vitest-environment node
import type { Database } from '@/lib/db'
import { videoCredits } from '@/lib/db/schema'
import { formatFreeVideoLastDay } from '@/lib/video-offer'
import { creditExpiresAt, utcDay } from '@/lib/videos/credit-dates'
import { createTestDb } from '@/test/db'
import { DrizzleQueryError } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { DELETE, GET, POST } from './route'

const { testDb, requireAdmin, isVideoSalesEnabled } = vi.hoisted(() => ({
  testDb: { current: null as unknown as Database },
  requireAdmin: vi.fn(),
  isVideoSalesEnabled: vi.fn(),
}))

vi.mock('@/lib/db', () => ({
  get db() {
    return testDb.current
  },
}))
vi.mock('@/lib/auth/server', () => ({ auth: {} }))
vi.mock('@/lib/tracking/api', () => ({
  requireAdmin: (...args: unknown[]) => requireAdmin(...args),
}))
vi.mock('@/lib/videos/enabled', () => ({
  isVideoSalesEnabled: () => isVideoSalesEnabled(),
}))

const URL = 'http://localhost/api/admin/video-credits'
const IN_A_MONTH = utcDay(new Date(), 30)

function send(method: 'POST' | 'DELETE', body: unknown) {
  const request = new Request(URL, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return method === 'POST' ? POST(request) : DELETE(request)
}

describe('/api/admin/video-credits', () => {
  let close: () => Promise<void>

  beforeAll(async () => {
    const created = await createTestDb()
    testDb.current = created.db
    close = created.close
  })

  afterAll(async () => {
    await close()
  })

  beforeEach(async () => {
    await testDb.current.delete(videoCredits)
    requireAdmin.mockReset().mockResolvedValue(null)
    isVideoSalesEnabled.mockReset().mockReturnValue(true)
  })

  it('is not found while video sales are off', async () => {
    isVideoSalesEnabled.mockReturnValue(false)

    expect((await GET(new Request(URL))).status).toBe(404)
    expect(
      (await send('POST', { email: 'a@example.com', lastDay: IN_A_MONTH }))
        .status
    ).toBe(404)
  })

  it('needs the admin session', async () => {
    requireAdmin.mockResolvedValue(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    )

    expect((await GET(new Request(URL))).status).toBe(401)
    expect(
      (await send('POST', { email: 'a@example.com', lastDay: IN_A_MONTH }))
        .status
    ).toBe(401)
    expect(await testDb.current.select().from(videoCredits)).toEqual([])
  })

  it('gives a free video and lists it', async () => {
    const response = await send('POST', {
      email: 'Creator@Example.com',
      lastDay: IN_A_MONTH,
    })

    expect(response.status).toBe(201)
    expect((await response.json()).credit.email).toBe('creator@example.com')
    const list = await (await GET(new Request(URL))).json()
    expect(list.credits.map((c: { email: string }) => c.email)).toEqual([
      'creator@example.com',
    ])
  })

  it('refuses a bad email, a past day and a day over a year away', async () => {
    const bad = await send('POST', { email: 'nope', lastDay: IN_A_MONTH })
    const past = await send('POST', {
      email: 'a@example.com',
      lastDay: '2020-01-01',
    })
    const far = await send('POST', {
      email: 'a@example.com',
      lastDay: utcDay(new Date(), 400),
    })

    expect(bad.status).toBe(400)
    expect((await bad.json()).error).toBe('Enter a valid email address')
    expect(past.status).toBe(400)
    expect(far.status).toBe(400)
    expect(await testDb.current.select().from(videoCredits)).toEqual([])
  })

  it('says when the email already has a free video waiting', async () => {
    const lastDay = utcDay(new Date(), 60)
    await testDb.current.insert(videoCredits).values({
      email: 'ana@example.com',
      source: 'waitlist',
      expiresAt: creditExpiresAt(lastDay),
    })

    const response = await send('POST', {
      email: 'ana@example.com',
      lastDay: IN_A_MONTH,
    })

    expect(response.status).toBe(409)
    expect((await response.json()).error).toBe(
      `This email already has a free video waiting, until ${formatFreeVideoLastDay(lastDay)}`
    )
  })

  it('logs a failed query without the email', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failure = new DrizzleQueryError(
      'insert into "video_credit" ("email") values ($1)',
      ['creator@example.com'],
      Object.assign(new Error('terminating connection'), { code: '57P01' })
    )
    const real = testDb.current
    testDb.current = new Proxy({} as Database, {
      get: () => () => {
        throw failure
      },
    })

    try {
      expect(
        (
          await send('POST', {
            email: 'creator@example.com',
            lastDay: IN_A_MONTH,
          })
        ).status
      ).toBe(500)
      expect(
        (await send('DELETE', { email: 'creator@example.com' })).status
      ).toBe(500)
      expect(logged.mock.calls).toEqual([
        ['Failed to give a free video credit:', '57P01'],
        ['Failed to remove a free video credit:', '57P01'],
      ])
    } finally {
      testDb.current = real
      logged.mockRestore()
    }
  })

  it('removes an unused free video, and says when there is none', async () => {
    await send('POST', { email: 'creator@example.com', lastDay: IN_A_MONTH })

    expect(
      (await send('DELETE', { email: 'creator@example.com' })).status
    ).toBe(200)
    expect(
      (await send('DELETE', { email: 'creator@example.com' })).status
    ).toBe(404)
  })
})
