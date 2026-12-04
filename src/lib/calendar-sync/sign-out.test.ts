import { loadDayNotes, saveDayNotes } from '@/lib/day-notes'
import { loadCalendarData, saveCalendarData } from '@/lib/storage'
import { beforeEach, describe, expect, it } from 'vitest'
import { forgetSyncedCalendar } from './sign-out'
import { clearSyncState, loadSyncState, saveSyncState } from './sync'

const FR_DAY = {
  visits: [{ id: '1', countryCode: 'FR', date: new Date(2026, 2, 10) }],
}
const NOTES = { '2026-03-10': 'Paris' }

describe('forgetSyncedCalendar', () => {
  beforeEach(() => {
    localStorage.clear()
    clearSyncState()
  })

  it('removes trips and notes that are saved in the account', () => {
    saveCalendarData(FR_DAY)
    saveDayNotes(NOTES)
    saveSyncState({
      userId: 'ana',
      version: 2,
      base: { '2026-03-10': ['FR'] },
      baseNotes: NOTES,
    })

    forgetSyncedCalendar()

    expect(loadCalendarData()).toBeNull()
    expect(loadDayNotes()).toEqual({})
    expect(loadSyncState()).toBeNull()
  })

  it('keeps trips that have changes not yet saved to the account', () => {
    saveCalendarData(FR_DAY)
    saveSyncState({ userId: 'ana', version: 2, base: {}, baseNotes: {} })

    forgetSyncedCalendar()

    expect(loadCalendarData()?.visits).toHaveLength(1)
    expect(loadSyncState()).toBeNull()
  })

  it('keeps trips and notes when a note isn’t saved to the account yet', () => {
    saveCalendarData(FR_DAY)
    saveDayNotes(NOTES)
    saveSyncState({
      userId: 'ana',
      version: 2,
      base: { '2026-03-10': ['FR'] },
      baseNotes: {},
    })

    forgetSyncedCalendar()

    expect(loadCalendarData()?.visits).toHaveLength(1)
    expect(loadDayNotes()).toEqual(NOTES)
  })

  it('keeps trips on a device that never synced', () => {
    saveCalendarData(FR_DAY)

    forgetSyncedCalendar()

    expect(loadCalendarData()?.visits).toHaveLength(1)
  })
})
