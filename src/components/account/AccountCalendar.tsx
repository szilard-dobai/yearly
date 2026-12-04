'use client'

import { type CalendarDays, countCalendarDays } from '@/lib/calendar-sync/days'
import {
  readStoredCalendar,
  readStoredDays,
  writeStoredCalendar,
} from '@/lib/calendar-sync/local'
import {
  type FirstSyncRequest,
  runCalendarSync,
} from '@/lib/calendar-sync/sync'
import { trackEvent } from '@/lib/tracking'
import Link from 'next/link'
import { useReportAccountCalendarStatus } from './AccountCalendarStatus'
import FirstSyncDialog from './FirstSyncDialog'
import { useEffect, useRef, useState } from 'react'

type State =
  | { status: 'loading' }
  | { status: 'saved'; days: number }
  | { status: 'error' }

export default function AccountCalendar({
  userId,
  onSaved,
}: {
  userId: string
  onSaved?: (days: CalendarDays) => void
}) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [firstSyncRequest, setFirstSyncRequest] =
    useState<FirstSyncRequest | null>(null)
  const reportStatus = useReportAccountCalendarStatus()
  const onSavedRef = useRef(onSaved)

  useEffect(() => {
    onSavedRef.current = onSaved
  })

  useEffect(() => {
    let cancelled = false
    runCalendarSync({
      userId,
      refresh: true,
      readLocal: readStoredCalendar,
      chooseFirstSync: (summary) =>
        new Promise((resolve) => {
          setFirstSyncRequest({
            summary,
            resolve: (choice) => {
              setFirstSyncRequest(null)
              resolve(choice)
            },
          })
        }),
      writeLocal: writeStoredCalendar,
    })
      .then(({ firstSync }) => {
        if (firstSync) {
          trackEvent('account_calendar_linked', {
            choice: firstSync,
            source: 'account',
          })
        }
        if (!cancelled) {
          const days = readStoredDays()
          setState({ status: 'saved', days: countCalendarDays(days) })
          reportStatus?.('saved')
          onSavedRef.current?.(days)
        }
      })
      .catch((error: unknown) => {
        console.error('Failed to sync calendar:', error)
        if (!cancelled) {
          setState({ status: 'error' })
          reportStatus?.('error')
        }
      })
    return () => {
      cancelled = true
    }
  }, [userId, reportStatus])

  const linkClassName =
    'font-medium text-gray-900 underline underline-offset-2 dark:text-zinc-100'

  return (
    <div
      role="status"
      className="space-y-2 text-sm text-gray-600 dark:text-zinc-400"
    >
      {state.status === 'loading' && <p>Checking your saved trips…</p>}
      {state.status === 'error' && (
        <p>We couldn&apos;t reach your saved trips. Try again in a moment.</p>
      )}
      {state.status === 'saved' && (
        <p>
          {state.days > 0
            ? `${state.days} ${state.days === 1 ? 'day of trips is' : 'days of trips are'} saved to your account.`
            : 'Trips you add are saved to your account.'}{' '}
          Sign in on your phone or computer to see the same calendar there.
        </p>
      )}
      <FirstSyncDialog request={firstSyncRequest} />
      <p>
        <Link href="/create" className={linkClassName}>
          Open your calendar
        </Link>
      </p>
    </div>
  )
}
