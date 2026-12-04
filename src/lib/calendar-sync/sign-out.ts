import { clearDayNotes, loadDayNotes, sameDayNotes } from '@/lib/day-notes'
import { clearCalendarData, loadCalendarData } from '@/lib/storage'
import { sameCalendarDays, toCalendarDays } from './days'
import { clearSyncState, loadSyncState } from './sync'

export function forgetSyncedCalendar() {
  const state = loadSyncState()
  const local = loadCalendarData()
  const isSaved =
    state !== null &&
    (local === null ||
      sameCalendarDays(toCalendarDays(local.visits), state.base)) &&
    sameDayNotes(loadDayNotes(), state.baseNotes)

  if (isSaved) {
    clearCalendarData()
    clearDayNotes()
  }
  clearSyncState()
}
