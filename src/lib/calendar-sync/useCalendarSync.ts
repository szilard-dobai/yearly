'use client'

import { authClient } from '@/lib/auth/client'
import type { DayNotes } from '@/lib/day-notes'
import { trackEvent } from '@/lib/tracking'
import type { CalendarData } from '@/lib/types'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  type CalendarSnapshot,
  type FirstSyncSummary,
  fromCalendarDays,
  toCalendarDays,
} from './days'
import {
  type FirstSyncChoice,
  type FirstSyncRequest,
  needsSync,
  runCalendarSync,
  UnauthorizedError,
} from './sync'

export type SyncStatus = 'saving' | 'saved' | 'error'

export interface SyncAccount {
  id: string
  email: string
}

export const SAVE_DELAY_MS = 1000
export const RETRY_DELAY_MS = 15_000

interface CalendarSyncOptions {
  calendarData: CalendarData
  notes: DayNotes
  onRemoteChange: (data: CalendarData, notes: DayNotes) => void
}

export function useCalendarSync({
  calendarData,
  notes,
  onRemoteChange,
}: CalendarSyncOptions) {
  const [account, setAccount] = useState<SyncAccount | null>(null)
  const [sessionChecked, setSessionChecked] = useState(false)
  const [status, setStatus] = useState<SyncStatus>('saving')
  const [firstSyncRequest, setFirstSyncRequest] =
    useState<FirstSyncRequest | null>(null)
  const dataRef = useRef(calendarData)
  const notesRef = useRef(notes)
  const onRemoteChangeRef = useRef(onRemoteChange)
  const accountRef = useRef<SyncAccount | null>(null)
  const runningRef = useRef(false)
  const queuedRef = useRef<boolean | null>(null)
  const retryRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    dataRef.current = calendarData
    notesRef.current = notes
    onRemoteChangeRef.current = onRemoteChange
  })

  const chooseFirstSync = useCallback(
    (summary: FirstSyncSummary) =>
      new Promise<FirstSyncChoice>((resolve) => {
        setFirstSyncRequest({
          summary,
          resolve: (choice) => {
            setFirstSyncRequest(null)
            resolve(choice)
          },
        })
      }),
    []
  )

  const readLocal = useCallback(
    (): CalendarSnapshot => ({
      days: toCalendarDays(dataRef.current.visits),
      notes: notesRef.current,
    }),
    []
  )

  const run = useCallback(
    async function runSync(refresh: boolean): Promise<void> {
      const current = accountRef.current
      if (!current) return
      if (runningRef.current) {
        queuedRef.current = (queuedRef.current ?? false) || refresh
        return
      }
      if (!refresh && !needsSync(current.id, readLocal())) return

      runningRef.current = true
      clearTimeout(retryRef.current)
      setStatus('saving')
      let followUp: boolean | null = null

      try {
        const { pending, firstSync } = await runCalendarSync({
          userId: current.id,
          refresh,
          chooseFirstSync,
          readLocal,
          writeLocal: ({ days, notes }) => {
            const data = {
              visits: fromCalendarDays(days, dataRef.current.visits),
            }
            dataRef.current = data
            notesRef.current = notes
            onRemoteChangeRef.current(data, notes)
          },
        })
        setStatus('saved')
        if (firstSync) {
          trackEvent('account_calendar_linked', {
            choice: firstSync,
            source: 'create',
          })
        }
        if (pending) followUp = false
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          accountRef.current = null
          setAccount(null)
        } else {
          console.error('Failed to sync calendar:', error)
          setStatus('error')
          retryRef.current = setTimeout(
            () => void runSync(true),
            RETRY_DELAY_MS
          )
        }
      } finally {
        runningRef.current = false
      }

      const next = queuedRef.current ?? followUp
      queuedRef.current = null
      if (next !== null) await runSync(next)
    },
    [chooseFirstSync, readLocal]
  )

  const loadSession = useCallback(
    async (isCancelled: () => boolean) => {
      try {
        const { data } = await authClient.getSession()
        if (isCancelled()) return
        setSessionChecked(true)
        if (!data || accountRef.current?.id === data.user.id) return
        const next = { id: data.user.id, email: data.user.email }
        accountRef.current = next
        setAccount(next)
        void run(true)
      } catch (error) {
        console.error('Failed to check the session:', error)
      }
    },
    [run]
  )

  useEffect(() => {
    let cancelled = false
    void loadSession(() => cancelled)
    return () => {
      cancelled = true
      clearTimeout(retryRef.current)
    }
  }, [loadSession])

  const checkSession = useCallback(() => {
    void loadSession(() => false)
  }, [loadSession])

  useEffect(() => {
    if (!account) return
    const timer = setTimeout(() => void run(false), SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [account, calendarData, notes, run])

  const ready = account !== null && status === 'saved' && !firstSyncRequest

  return {
    account,
    sessionChecked,
    status,
    ready,
    firstSyncRequest,
    checkSession,
  }
}
