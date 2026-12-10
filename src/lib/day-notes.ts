import { z } from 'zod'

export type DayNotes = Record<string, string>

export const MAX_NOTE_LENGTH = 200
export const MAX_NOTED_DAYS = 366 * 10

const NOTES_STORAGE_KEY = 'yearly-day-notes'

export const dayNotesSchema = z
  .record(
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    z
      .string()
      .max(MAX_NOTE_LENGTH)
      .refine((note) => note.trim().length > 0)
  )
  .refine((notes) => Object.keys(notes).length <= MAX_NOTED_DAYS)

export function cleanNote(text: string) {
  return text.replace(/\s*\n\s*/g, ' ').slice(0, MAX_NOTE_LENGTH)
}

export function setDayNote(
  notes: DayNotes,
  dayKey: string,
  text: string
): DayNotes {
  const note = cleanNote(text)
  if (note.trim()) {
    const isNewDay = !Object.hasOwn(notes, dayKey)
    if (isNewDay && Object.keys(notes).length >= MAX_NOTED_DAYS) return notes
    return { ...notes, [dayKey]: note }
  }
  if (!(dayKey in notes)) return notes
  const next = { ...notes }
  delete next[dayKey]
  return next
}

export function sameDayNotes(a: DayNotes, b: DayNotes) {
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && a[key] === b[key])
  )
}

export function mergeDayNotes(
  base: DayNotes,
  local: DayNotes,
  remote: DayNotes
): DayNotes {
  const merged: DayNotes = {}
  const keys = new Set([
    ...Object.keys(base),
    ...Object.keys(local),
    ...Object.keys(remote),
  ])
  for (const key of keys) {
    const note = local[key] === base[key] ? remote[key] : local[key]
    if (note !== undefined) merged[key] = note
  }
  return merged
}

export function groupNotesByMonth(notes: DayNotes, year: number): DayNotes[] {
  const months: DayNotes[] = Array.from({ length: 12 }, () => ({}))
  const prefix = `${year}-`
  for (const key of Object.keys(notes).sort()) {
    if (!key.startsWith(prefix)) continue
    const month = months[Number(key.slice(5, 7)) - 1]
    if (month) month[key] = notes[key]
  }
  return months
}

export function loadDayNotes(): DayNotes {
  try {
    const json = localStorage.getItem(NOTES_STORAGE_KEY)
    if (!json) return {}
    const result = dayNotesSchema.safeParse(JSON.parse(json))
    return result.success ? result.data : {}
  } catch {
    return {}
  }
}

export function saveDayNotes(notes: DayNotes) {
  try {
    if (Object.keys(notes).length === 0) {
      localStorage.removeItem(NOTES_STORAGE_KEY)
    } else {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes))
    }
  } catch (error) {
    console.error('Failed to save day notes:', error)
  }
}

export function clearDayNotes() {
  try {
    localStorage.removeItem(NOTES_STORAGE_KEY)
  } catch {}
}
