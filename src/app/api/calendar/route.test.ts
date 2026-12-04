import { MAX_CALENDAR_DAYS } from '@/lib/calendar-sync/days'
import { MAX_NOTE_LENGTH, MAX_NOTED_DAYS } from '@/lib/day-notes'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET, PUT } from './route'

const { getSession, getCalendar, saveCalendar } = vi.hoisted(() => ({
  getSession: vi.fn(),
  getCalendar: vi.fn(),
  saveCalendar: vi.fn(),
}))

vi.mock('@/lib/auth/server', () => ({ auth: { api: { getSession } } }))
vi.mock('@/lib/db', () => ({ db: {} }))
vi.mock('@/lib/calendar-sync/store', () => ({ getCalendar, saveCalendar }))

const DAYS = { '2026-03-10': ['FR'] }

function fullCalendar(dayCount: number) {
  const start = Date.UTC(2000, 0, 1)
  return Object.fromEntries(
    Array.from({ length: dayCount }, (_, index) => [
      new Date(start + index * 86_400_000).toISOString().slice(0, 10),
      ['FR', 'DE'],
    ])
  )
}

function get() {
  return GET(new Request('http://localhost:3000/api/calendar'))
}

function put(body: unknown, site = 'same-origin') {
  return PUT(
    new Request('http://localhost:3000/api/calendar', {
      method: 'PUT',
      headers: { 'sec-fetch-site': site, 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  )
}

describe('/api/calendar', () => {
  beforeEach(() => {
    getSession.mockResolvedValue({ user: { id: 'ana' } })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it('requires a signed-in person', async () => {
    getSession.mockResolvedValue(null)

    expect((await get()).status).toBe(401)
    expect((await put({ days: DAYS, baseVersion: 0 })).status).toBe(401)
    expect(saveCalendar).not.toHaveBeenCalled()
  })

  it('checks the session in the database, so a deleted account can’t keep saving', async () => {
    saveCalendar.mockResolvedValue({ ok: true, version: 1 })
    await put({ days: DAYS, baseVersion: 0 })

    expect(getSession).toHaveBeenCalledWith(
      expect.objectContaining({ query: { disableCookieCache: true } })
    )
  })

  it('returns the signed-in person’s calendar without caching', async () => {
    getCalendar.mockResolvedValue({ days: DAYS, version: 3 })

    const response = await get()

    expect(getCalendar).toHaveBeenCalledWith({}, 'ana')
    expect(await response.json()).toEqual({ days: DAYS, version: 3 })
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it('saves a calendar and returns its new version', async () => {
    saveCalendar.mockResolvedValue({ ok: true, version: 4 })

    const response = await put({ days: DAYS, baseVersion: 3 })

    expect(saveCalendar).toHaveBeenCalledWith(
      {},
      'ana',
      { days: DAYS, notes: undefined },
      3
    )
    expect(await response.json()).toEqual({ version: 4 })
  })

  it('saves day notes with the calendar', async () => {
    saveCalendar.mockResolvedValue({ ok: true, version: 4 })
    const notes = { '2026-03-10': 'Concert at 8pm' }

    await put({ days: DAYS, notes, baseVersion: 3 })

    expect(saveCalendar).toHaveBeenCalledWith(
      {},
      'ana',
      { days: DAYS, notes },
      3
    )
  })

  it('returns 409 with the latest calendar when the save is out of date', async () => {
    saveCalendar.mockResolvedValue({
      ok: false,
      remote: { days: { '2026-03-11': ['IT'] }, version: 5 },
    })

    const response = await put({ days: DAYS, baseVersion: 3 })

    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      days: { '2026-03-11': ['IT'] },
      version: 5,
    })
  })

  it('refuses saves from other sites', async () => {
    expect(
      (await put({ days: DAYS, baseVersion: 0 }, 'cross-site')).status
    ).toBe(403)
    expect(saveCalendar).not.toHaveBeenCalled()
  })

  it.each([
    ['broken JSON', '{'],
    ['a missing version', { days: DAYS }],
    ['a bad day', { days: { tomorrow: ['FR'] }, baseVersion: 0 }],
    [
      'three countries on a day',
      { days: { '2026-03-10': ['FR', 'DE', 'IT'] }, baseVersion: 0 },
    ],
    [
      'a note that is too long',
      { days: DAYS, notes: { '2026-03-10': 'x'.repeat(201) }, baseVersion: 0 },
    ],
    [
      'a blank note',
      { days: DAYS, notes: { '2026-03-10': '  ' }, baseVersion: 0 },
    ],
    [
      'a note on a bad day',
      { days: DAYS, notes: { tomorrow: 'Flight' }, baseVersion: 0 },
    ],
  ])('rejects %s', async (_label, body) => {
    expect((await put(body)).status).toBe(400)
    expect(saveCalendar).not.toHaveBeenCalled()
  })

  it('saves two countries on every day of the most years a calendar holds', async () => {
    saveCalendar.mockResolvedValue({ ok: true, version: 1 })
    const days = fullCalendar(MAX_CALENDAR_DAYS)

    const response = await put({ days, baseVersion: 0 })

    expect(response.status).toBe(200)
    expect(saveCalendar).toHaveBeenCalledWith(
      {},
      'ana',
      { days, notes: undefined },
      0
    )
  })

  it('saves the most days and the most notes, each as long as allowed', async () => {
    saveCalendar.mockResolvedValue({ ok: true, version: 1 })
    const days = fullCalendar(MAX_CALENDAR_DAYS)
    const notes = Object.fromEntries(
      Object.keys(days)
        .slice(0, MAX_NOTED_DAYS)
        .map((day) => [day, '"'.repeat(MAX_NOTE_LENGTH)])
    )

    const response = await put({ days, notes, baseVersion: 0 })

    expect(response.status).toBe(200)
  })

  it('refuses a calendar with more days than that', async () => {
    const response = await put({
      days: fullCalendar(MAX_CALENDAR_DAYS + 1),
      baseVersion: 0,
    })

    expect(response.status).toBe(400)
    expect(saveCalendar).not.toHaveBeenCalled()
  })

  it('rejects a calendar that is too large', async () => {
    const response = await put({
      days: DAYS,
      baseVersion: 0,
      pad: 'x'.repeat(2_200_000),
    })

    expect(response.status).toBe(413)
  })
})
