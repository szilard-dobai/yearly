import { z } from 'zod'

import { MAX_CALENDAR_YEARS } from './constants'
import type { CalendarData } from './types'
import { MAX_COUNTRIES_PER_DAY } from './visits'

const STORAGE_KEY = 'countries-in-year'
const MAX_VISITS = 366 * MAX_COUNTRIES_PER_DAY * MAX_CALENDAR_YEARS

/**
 * Zod schema for validating serialized calendar data
 */
const serializedVisitSchema = z.object({
  id: z.string().min(1),
  countryCode: z.string().length(2),
  date: z.iso.datetime(),
})

const serializedCalendarDataSchema = z.object({
  visits: z.array(serializedVisitSchema).max(MAX_VISITS),
})

type SerializedCalendarData = z.infer<typeof serializedCalendarDataSchema>

/**
 * Serialize calendar data for storage
 * Converts Date objects to ISO strings
 * @param data - Calendar data to serialize
 * @returns Serialized calendar data
 */
function serializeCalendarData(data: CalendarData): SerializedCalendarData {
  return {
    visits: data.visits.map((visit) => ({
      ...visit,
      date: visit.date.toISOString(),
    })),
  }
}

/**
 * Deserialize calendar data from storage
 * Converts ISO strings back to Date objects
 * @param data - Serialized calendar data
 * @returns Calendar data with Date objects
 */
function deserializeCalendarData(data: SerializedCalendarData): CalendarData {
  return {
    visits: data.visits.map((visit) => ({
      ...visit,
      date: new Date(visit.date),
    })),
  }
}

/**
 * Save calendar data to local storage
 * @param data - Calendar data to save
 */
export function saveCalendarData(data: CalendarData): void {
  try {
    const serialized = serializeCalendarData(data)
    const json = JSON.stringify(serialized)
    localStorage.setItem(STORAGE_KEY, json)
  } catch (error) {
    console.error('Failed to save calendar data:', error)
    throw new Error('Failed to save calendar data to local storage')
  }
}

/**
 * Load calendar data from local storage
 * @returns Calendar data or null if not found
 */
export function loadCalendarData(): CalendarData | null {
  try {
    const json = localStorage.getItem(STORAGE_KEY)
    if (!json) return null

    const parsed: unknown = JSON.parse(json)
    const result = serializedCalendarDataSchema.safeParse(parsed)

    if (!result.success) {
      console.error('Invalid stored calendar data:', result.error.issues)
      return null
    }

    return deserializeCalendarData(result.data)
  } catch (error) {
    console.error('Failed to load calendar data:', error)
    return null
  }
}

/**
 * Clear calendar data from local storage
 */
export function clearCalendarData(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (error) {
    console.error('Failed to clear calendar data:', error)
  }
}

/**
 * Check if local storage is available
 * @returns True if local storage is available
 */
export function isLocalStorageAvailable(): boolean {
  try {
    const test = '__storage_test__'
    localStorage.setItem(test, test)
    localStorage.removeItem(test)
    return true
  } catch {
    return false
  }
}
