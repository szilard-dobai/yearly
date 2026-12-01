import type { Database } from '@/lib/db'
import { videoCredits } from '@/lib/db/schema'
import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import { creditExpiresAt } from './credit-dates'

export type GiftedCredit = {
  email: string
  expiresAt: string
  usedAt: string | null
  createdAt: string
}

type CreditRow = typeof videoCredits.$inferSelect

function toGiftedCredit(row: CreditRow): GiftedCredit {
  return {
    email: row.email,
    expiresAt: row.expiresAt.toISOString(),
    usedAt: row.usedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  }
}

export type GiveCreditResult =
  | { ok: true; credit: GiftedCredit }
  | { ok: false; reason: 'waiting'; expiresAt: string }
  | { ok: false; reason: 'used'; usedAt: string }

export async function giveCredit(
  db: Database,
  input: { email: string; lastDay: string }
): Promise<GiveCreditResult> {
  const email = input.email.trim().toLowerCase()
  const [inserted] = await db
    .insert(videoCredits)
    .values({
      email,
      source: 'gift',
      expiresAt: creditExpiresAt(input.lastDay),
    })
    .onConflictDoUpdate({
      target: videoCredits.email,
      set: {
        source: 'gift',
        expiresAt: creditExpiresAt(input.lastDay),
        createdAt: sql`now()`,
      },
      setWhere: and(
        isNull(videoCredits.usedAt),
        sql`${videoCredits.expiresAt} <= now()`
      ),
    })
    .returning()
  if (inserted) return { ok: true, credit: toGiftedCredit(inserted) }

  const [existing] = await db
    .select()
    .from(videoCredits)
    .where(eq(videoCredits.email, email))
  if (existing?.usedAt) {
    return { ok: false, reason: 'used', usedAt: existing.usedAt.toISOString() }
  }
  return {
    ok: false,
    reason: 'waiting',
    expiresAt: (existing?.expiresAt ?? new Date()).toISOString(),
  }
}

export async function listGiftedCredits(
  db: Database,
  limit = 200
): Promise<GiftedCredit[]> {
  const rows = await db
    .select()
    .from(videoCredits)
    .where(eq(videoCredits.source, 'gift'))
    .orderBy(desc(videoCredits.createdAt))
    .limit(limit)
  return rows.map(toGiftedCredit)
}

export async function removeUnusedCredit(db: Database, email: string) {
  const removed = await db
    .delete(videoCredits)
    .where(
      and(
        eq(videoCredits.email, email.trim().toLowerCase()),
        isNull(videoCredits.usedAt)
      )
    )
    .returning({ email: videoCredits.email })
  return removed.length > 0
}
