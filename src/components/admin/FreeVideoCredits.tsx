'use client'

import ConfirmDeleteButton from '@/components/admin/ConfirmDeleteButton'
import StatusBadge, { type BadgeTone } from '@/components/admin/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  giveFreeVideo,
  listFreeVideos,
  removeFreeVideo,
} from '@/lib/admin/client'
import { formatDateTime } from '@/lib/admin/format'
import { cn } from '@/lib/utils'
import { formatFreeVideoLastDay } from '@/lib/video-offer'
import { lastDayOf, MAX_GIFT_DAYS, utcDay } from '@/lib/videos/credit-dates'
import type { GiftedCredit } from '@/lib/videos/credits'
import { Gift, Loader2 } from 'lucide-react'
import { type FormEvent, useCallback, useEffect, useState } from 'react'

const DEFAULT_DAYS = 30

function statusOf(credit: GiftedCredit, now: number): [string, BadgeTone] {
  if (credit.usedAt) return ['Used', 'good']
  if (new Date(credit.expiresAt).getTime() <= now) return ['Expired', 'muted']
  return ['Waiting', 'busy']
}

function detailOf(credit: GiftedCredit, now: number) {
  const lastDay = formatFreeVideoLastDay(lastDayOf(credit.expiresAt))
  if (credit.usedAt) return `Used ${formatDateTime(credit.usedAt)}`
  if (new Date(credit.expiresAt).getTime() <= now) return `Ended ${lastDay}`
  return `Until ${lastDay}`
}

export default function FreeVideoCredits({
  className,
  onUnauthorized,
  onChange,
}: {
  className?: string
  onUnauthorized: () => void
  onChange: () => void
}) {
  const [today] = useState(() => new Date())
  const [credits, setCredits] = useState<GiftedCredit[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [email, setEmail] = useState('')
  const [lastDay, setLastDay] = useState(() => utcDay(today, DEFAULT_DAYS))
  const [isSaving, setIsSaving] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(
    null
  )

  const load = useCallback(async () => {
    try {
      const data = await listFreeVideos(onUnauthorized)
      setCredits(data.credits)
      setLoadError('')
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unknown error')
    }
  }, [onUnauthorized])

  useEffect(() => {
    const timeout = setTimeout(load, 0)
    return () => clearTimeout(timeout)
  }, [load])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setIsSaving(true)
    setResult(null)
    try {
      const { credit } = await giveFreeVideo({ email, lastDay }, onUnauthorized)
      setResult({
        ok: true,
        text: `${credit.email} has a free video until ${formatFreeVideoLastDay(lastDayOf(credit.expiresAt))}. They claim it by signing in on yearly.world with this email.`,
      })
      setEmail('')
      await load()
      onChange()
    } catch (error) {
      setResult({
        ok: false,
        text: error instanceof Error ? error.message : 'Unknown error',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleRemove = async (credit: GiftedCredit) => {
    await removeFreeVideo(credit.email, onUnauthorized)
    await load()
    onChange()
  }

  const now = today.getTime()

  return (
    <section
      aria-labelledby="free-videos-heading"
      className={cn('space-y-5 p-4 md:p-6', className)}
    >
      <div className="space-y-1">
        <h2
          id="free-videos-heading"
          className="flex items-center gap-2 text-lg font-semibold"
        >
          <Gift className="size-5" />
          Free videos
        </h2>
        <p className="text-sm text-gray-600 dark:text-zinc-400">
          Give someone one free pack, year or month. When they sign in on
          yearly.world with this email, the video dialog shows &ldquo;Your first
          video is free&rdquo; until the last day. Unused ones are deleted after
          that.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end"
      >
        <div className="grid gap-1.5">
          <Label htmlFor="free-video-email">Email address</Label>
          <Input
            id="free-video-email"
            type="email"
            required
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="free-video-last-day">Last day</Label>
          <Input
            id="free-video-last-day"
            type="date"
            required
            min={utcDay(today)}
            max={utcDay(today, MAX_GIFT_DAYS)}
            value={lastDay}
            onChange={(event) => setLastDay(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="size-4 animate-spin" />}
          Give a free video
        </Button>
      </form>

      {result && (
        <p
          role={result.ok ? 'status' : 'alert'}
          className={cn(
            'rounded-lg p-3 text-sm',
            result.ok
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400'
          )}
        >
          {result.text}
        </p>
      )}

      {loadError ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {loadError}
        </p>
      ) : credits === null ? (
        <Loader2 className="size-5 animate-spin text-gray-400" />
      ) : credits.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-zinc-400">
          No free videos given yet.
        </p>
      ) : (
        <ul className="divide-y divide-gray-200 border-t border-gray-200 dark:divide-white/8 dark:border-white/8">
          {credits.map((credit) => {
            const [label, tone] = statusOf(credit, now)
            return (
              <li
                key={credit.email}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
              >
                <span className="min-w-0 flex-1 truncate font-medium text-gray-900 dark:text-zinc-100">
                  {credit.email}
                </span>
                <StatusBadge label={label} tone={tone} />
                <span className="text-sm whitespace-nowrap text-gray-500 dark:text-zinc-500">
                  {detailOf(credit, now)}
                </span>
                {!credit.usedAt && (
                  <ConfirmDeleteButton
                    label="Remove"
                    title="Remove this free video?"
                    description={`${credit.email} won't get a free video any more. You can give one again later.`}
                    confirmLabel="Remove"
                    onConfirm={() => handleRemove(credit)}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
