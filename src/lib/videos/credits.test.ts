// @vitest-environment node
import type { Database } from '@/lib/db'
import { user, videoCredits, videoOrders } from '@/lib/db/schema'
import { createTestDb } from '@/test/db'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { creditExpiresAt, utcDay } from './credit-dates'
import { giveCredit, listGiftedCredits, removeUnusedCredit } from './credits'
import { createOrder, hasFreeVideo } from './orders'

const IN_A_MONTH = utcDay(new Date(), 30)
const IN_TWO_MONTHS = creditExpiresAt(utcDay(new Date(), 60))

describe('free video credits given in admin', () => {
  let db: Database
  let close: () => Promise<void>

  beforeAll(async () => {
    const created = await createTestDb()
    db = created.db
    close = created.close
  })

  afterAll(async () => {
    await close()
  })

  beforeEach(async () => {
    await db.delete(videoCredits)
    await db.delete(videoOrders)
    await db.delete(user)
  })

  it('gives a free video that the email can claim', async () => {
    const result = await giveCredit(db, {
      email: ' Creator@Example.com ',
      lastDay: IN_A_MONTH,
    })

    expect(result).toMatchObject({
      ok: true,
      credit: { email: 'creator@example.com', usedAt: null },
    })
    expect(await hasFreeVideo(db, 'creator@example.com')).toBe(true)
    expect((await db.select().from(videoCredits))[0].source).toBe('gift')
  })

  it("doesn't replace a free video that's still waiting", async () => {
    await db.insert(videoCredits).values({
      email: 'ana@example.com',
      source: 'waitlist',
      expiresAt: IN_TWO_MONTHS,
    })

    expect(
      await giveCredit(db, { email: 'ana@example.com', lastDay: IN_A_MONTH })
    ).toEqual({
      ok: false,
      reason: 'waiting',
      expiresAt: IN_TWO_MONTHS.toISOString(),
    })
    expect((await db.select().from(videoCredits))[0].source).toBe('waitlist')
  })

  it('gives a new one in place of an expired, unused one', async () => {
    await db.insert(videoCredits).values({
      email: 'ana@example.com',
      source: 'waitlist',
      expiresAt: new Date(Date.now() - 1000),
    })

    const result = await giveCredit(db, {
      email: 'ana@example.com',
      lastDay: IN_A_MONTH,
    })

    expect(result.ok).toBe(true)
    expect(await hasFreeVideo(db, 'ana@example.com')).toBe(true)
  })

  it("won't give a second free video to an email that used one", async () => {
    await db.insert(user).values({
      id: 'ana',
      name: '',
      email: 'ana@example.com',
      emailVerified: true,
      updatedAt: new Date(),
    })
    await giveCredit(db, { email: 'ana@example.com', lastDay: IN_A_MONTH })
    await createOrder(db, {
      userId: 'ana',
      email: 'ana@example.com',
      emailVerified: true,
      period: { pack: 'year', year: 2026 },
      data: { days: { '2026-07-14': ['FR'] }, weekStartsOn: 1 },
    })

    const result = await giveCredit(db, {
      email: 'ana@example.com',
      lastDay: IN_A_MONTH,
    })

    expect(result).toMatchObject({ ok: false, reason: 'used' })
  })

  it('lists only the free videos given in admin, newest first', async () => {
    await db.insert(videoCredits).values({
      email: 'waitlist@example.com',
      source: 'waitlist',
      expiresAt: IN_TWO_MONTHS,
    })
    await giveCredit(db, { email: 'first@example.com', lastDay: IN_A_MONTH })
    await db
      .update(videoCredits)
      .set({ createdAt: new Date(Date.now() - 60_000) })
    await giveCredit(db, { email: 'second@example.com', lastDay: IN_A_MONTH })

    expect((await listGiftedCredits(db)).map((credit) => credit.email)).toEqual(
      ['second@example.com', 'first@example.com']
    )
  })

  it('removes an unused free video but keeps a used one', async () => {
    await db.insert(user).values({
      id: 'bo',
      name: '',
      email: 'used@example.com',
      emailVerified: true,
      updatedAt: new Date(),
    })
    await giveCredit(db, { email: 'unused@example.com', lastDay: IN_A_MONTH })
    await giveCredit(db, { email: 'used@example.com', lastDay: IN_A_MONTH })
    await createOrder(db, {
      userId: 'bo',
      email: 'used@example.com',
      emailVerified: true,
      period: { pack: 'year', year: 2026 },
      data: { days: { '2026-07-14': ['FR'] }, weekStartsOn: 1 },
    })

    expect(await removeUnusedCredit(db, 'Unused@example.com')).toBe(true)
    expect(await removeUnusedCredit(db, 'used@example.com')).toBe(false)
    expect(
      (await db.select().from(videoCredits)).map((row) => row.email)
    ).toEqual(['used@example.com'])
  })
})
