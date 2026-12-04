// @vitest-environment node
import type { Database } from '@/lib/db'
import { calendars, user } from '@/lib/db/schema'
import { createTestDb } from '@/test/db'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { getCalendar, saveCalendar } from './store'

const DAYS = { '2026-03-10': ['FR', 'DE'] }
const NOTES = { '2026-03-10': 'Concert at 8pm' }

describe('calendar store', () => {
  let db: Database
  let close: () => Promise<void>

  beforeAll(async () => {
    ;({ db, close } = await createTestDb())
  })

  afterAll(async () => {
    await close()
  })

  beforeEach(async () => {
    await db.delete(calendars)
    await db.delete(user)
    await db.insert(user).values({
      id: 'ana',
      name: '',
      email: 'ana@example.com',
      updatedAt: new Date(),
    })
  })

  it('returns an empty calendar at version 0 before the first save', async () => {
    expect(await getCalendar(db, 'ana')).toEqual({
      days: {},
      notes: {},
      version: 0,
    })
  })

  it('saves the first calendar as version 1', async () => {
    expect(await saveCalendar(db, 'ana', { days: DAYS }, 0)).toEqual({
      ok: true,
      version: 1,
    })
    expect(await getCalendar(db, 'ana')).toEqual({
      days: DAYS,
      notes: {},
      version: 1,
    })
  })

  it('moves to the next version when saved on top of the latest one', async () => {
    await saveCalendar(db, 'ana', { days: DAYS }, 0)

    expect(
      await saveCalendar(db, 'ana', { days: { '2026-03-11': ['IT'] } }, 1)
    ).toEqual({
      ok: true,
      version: 2,
    })
    expect(await getCalendar(db, 'ana')).toEqual({
      days: { '2026-03-11': ['IT'] },
      notes: {},
      version: 2,
    })
  })

  it('refuses a save based on an old version and returns the latest one', async () => {
    await saveCalendar(db, 'ana', { days: DAYS }, 0)
    await saveCalendar(db, 'ana', { days: { '2026-03-11': ['IT'] } }, 1)

    expect(await saveCalendar(db, 'ana', { days: {} }, 1)).toEqual({
      ok: false,
      remote: { days: { '2026-03-11': ['IT'] }, notes: {}, version: 2 },
    })
  })

  it('refuses a second first save from another device', async () => {
    await saveCalendar(db, 'ana', { days: DAYS }, 0)

    expect(await saveCalendar(db, 'ana', { days: {} }, 0)).toEqual({
      ok: false,
      remote: { days: DAYS, notes: {}, version: 1 },
    })
  })

  it('saves day notes with the days', async () => {
    await saveCalendar(db, 'ana', { days: DAYS, notes: NOTES }, 0)
    await saveCalendar(
      db,
      'ana',
      { days: DAYS, notes: { '2026-03-11': 'Flight home' } },
      1
    )

    expect(await getCalendar(db, 'ana')).toEqual({
      days: DAYS,
      notes: { '2026-03-11': 'Flight home' },
      version: 2,
    })
  })

  it('keeps the notes when a save leaves them out', async () => {
    await saveCalendar(db, 'ana', { days: DAYS, notes: NOTES }, 0)

    await saveCalendar(db, 'ana', { days: { '2026-03-11': ['IT'] } }, 1)

    expect(await getCalendar(db, 'ana')).toEqual({
      days: { '2026-03-11': ['IT'] },
      notes: NOTES,
      version: 2,
    })
  })

  it('deletes the calendar with the account', async () => {
    await saveCalendar(db, 'ana', { days: DAYS }, 0)

    await db.delete(user)

    expect(await db.select().from(calendars)).toHaveLength(0)
  })
})
