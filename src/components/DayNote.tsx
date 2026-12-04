'use client'

import { Textarea } from '@/components/ui/textarea'
import { MAX_NOTE_LENGTH } from '@/lib/day-notes'
import { trackEvent } from '@/lib/tracking'
import { Lock } from 'lucide-react'
import Link from 'next/link'
import { useId } from 'react'

const COUNTDOWN_FROM = 20

interface DayNoteFieldProps {
  value: string
  onChange: (text: string) => void
}

export function DayNoteField({ value, onChange }: DayNoteFieldProps) {
  const id = useId()
  const remaining = MAX_NOTE_LENGTH - value.length

  return (
    <div className="mt-4">
      <label
        htmlFor={id}
        className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-zinc-500"
      >
        Note
      </label>
      <Textarea
        id={id}
        value={value}
        rows={2}
        maxLength={MAX_NOTE_LENGTH}
        enterKeyHint="done"
        placeholder="Add a note, like the event or the hotel"
        onChange={(event) => onChange(event.target.value)}
        onBlur={() => {
          if (value.trim() !== value) onChange(value.trim())
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          event.preventDefault()
          event.currentTarget.blur()
        }}
        className="mt-2 max-h-32 field-sizing-content dark:border-white/10 dark:bg-[#222222]"
      />
      {remaining <= COUNTDOWN_FROM && (
        <p
          aria-live="polite"
          className="mt-1 text-end text-xs text-gray-500 dark:text-zinc-400"
        >
          {remaining} {remaining === 1 ? 'character' : 'characters'} left
        </p>
      )}
    </div>
  )
}

export function DayNoteTeaser() {
  return (
    <p className="mt-4 flex items-start gap-2 text-sm text-gray-500 dark:text-zinc-400">
      <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>
        <Link
          href="/sign-in?next=/create"
          onClick={() => trackEvent('day_note_teaser_click')}
          className="font-medium text-gray-900 underline underline-offset-2 dark:text-zinc-100"
        >
          Sign in
        </Link>{' '}
        to add a note to this day, like the event or the hotel.
      </span>
    </p>
  )
}
