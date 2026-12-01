import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/tracking/api'
import { json, notFound, readJson } from '@/lib/videos/api'
import { isGiftLastDayAllowed, lastDayOf } from '@/lib/videos/credit-dates'
import {
  giveCredit,
  listGiftedCredits,
  removeUnusedCredit,
} from '@/lib/videos/credits'
import { isVideoSalesEnabled } from '@/lib/videos/enabled'
import { formatFreeVideoLastDay } from '@/lib/video-offer'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email())

const giveSchema = z.object({
  email: emailSchema,
  lastDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

const removeSchema = z.object({ email: emailSchema })

function failureCode(error: unknown) {
  const cause = error instanceof Error ? error.cause : undefined
  if (cause && typeof cause === 'object' && 'code' in cause) {
    return String(cause.code)
  }
  return error instanceof Error ? error.name : 'unknown'
}

async function guard(request: Request) {
  if (!isVideoSalesEnabled()) return notFound()
  return requireAdmin(request)
}

export async function GET(request: Request) {
  const denied = await guard(request)
  if (denied) return denied

  try {
    return json({ credits: await listGiftedCredits(db) })
  } catch (error) {
    console.error('Failed to list free video credits:', error)
    return json({ error: 'Failed to load free videos' }, 500)
  }
}

export async function POST(request: Request) {
  const denied = await guard(request)
  if (denied) return denied

  const read = await readJson(request)
  if (!read.ok) return read.response
  const parsed = giveSchema.safeParse(read.body)
  if (!parsed.success) {
    const emailIssue = parsed.error.issues.some((i) => i.path[0] === 'email')
    return json(
      { error: emailIssue ? 'Enter a valid email address' : 'Pick a date' },
      400
    )
  }
  if (!isGiftLastDayAllowed(parsed.data.lastDay)) {
    return json(
      { error: 'Pick a last day from today up to a year from now' },
      400
    )
  }

  try {
    const result = await giveCredit(db, parsed.data)
    if (result.ok) return json({ credit: result.credit }, 201)
    return json(
      {
        error:
          result.reason === 'used'
            ? `This email already used its free video, on ${formatFreeVideoLastDay(result.usedAt.slice(0, 10))}`
            : `This email already has a free video waiting, until ${formatFreeVideoLastDay(lastDayOf(result.expiresAt))}`,
        reason: result.reason,
      },
      409
    )
  } catch (error) {
    console.error('Failed to give a free video credit:', failureCode(error))
    return json({ error: 'Failed to give the free video' }, 500)
  }
}

export async function DELETE(request: Request) {
  const denied = await guard(request)
  if (denied) return denied

  const read = await readJson(request)
  if (!read.ok) return read.response
  const parsed = removeSchema.safeParse(read.body)
  if (!parsed.success) {
    return json({ error: 'Enter a valid email address' }, 400)
  }

  try {
    const removed = await removeUnusedCredit(db, parsed.data.email)
    return removed
      ? json({ removed: true })
      : json({ error: 'No unused free video for this email' }, 404)
  } catch (error) {
    console.error('Failed to remove a free video credit:', failureCode(error))
    return json({ error: 'Failed to remove the free video' }, 500)
  }
}
