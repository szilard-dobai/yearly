import { loadDayNotes, saveDayNotes } from '@/lib/day-notes'
import { loadCalendarData, saveCalendarData } from '@/lib/storage'
import {
  type CalendarDays,
  type CalendarSnapshot,
  fromCalendarDays,
  toCalendarDays,
} from './days'

export function readStoredDays(): CalendarDays {
  return toCalendarDays(loadCalendarData()?.visits ?? [])
}

export function readStoredCalendar(): CalendarSnapshot {
  return { days: readStoredDays(), notes: loadDayNotes() }
}

export function writeStoredCalendar({ days, notes }: CalendarSnapshot) {
  saveCalendarData({
    visits: fromCalendarDays(days, loadCalendarData()?.visits ?? []),
  })
  saveDayNotes(notes)
}
