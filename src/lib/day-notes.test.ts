import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearDayNotes,
  groupNotesByMonth,
  loadDayNotes,
  MAX_NOTE_LENGTH,
  MAX_NOTED_DAYS,
  mergeDayNotes,
  sameDayNotes,
  saveDayNotes,
  setDayNote,
} from './day-notes'

const D1 = '2026-03-10'
const D2 = '2026-03-11'

describe('setDayNote', () => {
  it('adds and changes a day’s note', () => {
    const notes = setDayNote({}, D1, 'Concert at 8pm')
    expect(notes).toEqual({ [D1]: 'Concert at 8pm' })
    expect(setDayNote(notes, D1, 'Concert at 9pm')).toEqual({
      [D1]: 'Concert at 9pm',
    })
  })

  it('keeps spaces while someone is still typing', () => {
    expect(setDayNote({}, D1, 'Concert ')).toEqual({ [D1]: 'Concert ' })
  })

  it('removes the note when it’s emptied or only spaces', () => {
    const notes = { [D1]: 'Paris', [D2]: 'Flight' }
    expect(setDayNote(notes, D1, '')).toEqual({ [D2]: 'Flight' })
    expect(setDayNote(notes, D1, '   ')).toEqual({ [D2]: 'Flight' })
  })

  it('returns the same notes when clearing a day without one', () => {
    const notes = { [D1]: 'Paris' }
    expect(setDayNote(notes, D2, '')).toBe(notes)
  })

  it('stops adding days at the limit but still edits existing notes', () => {
    const full = Object.fromEntries(
      Array.from({ length: MAX_NOTED_DAYS }, (_, i) => [
        `2000-01-${String(i).padStart(5, '0')}`,
        'x',
      ])
    )
    const firstDay = Object.keys(full)[0]

    expect(setDayNote(full, D1, 'One more')).toBe(full)
    expect(setDayNote(full, firstDay, 'Changed')[firstDay]).toBe('Changed')
  })

  it('turns line breaks into spaces and cuts long notes', () => {
    expect(setDayNote({}, D1, 'Hotel\n  check-in 3pm')).toEqual({
      [D1]: 'Hotel check-in 3pm',
    })
    expect(setDayNote({}, D1, 'x'.repeat(250))[D1]).toHaveLength(
      MAX_NOTE_LENGTH
    )
  })
})

describe('groupNotesByMonth', () => {
  it('puts each note of the year under its month, in date order', () => {
    const months = groupNotesByMonth(
      {
        '2026-03-14': 'Six Nations',
        '2026-01-17': 'Clásico',
        '2026-03-02': 'Flight out',
        '2026-12-31': 'Hogmanay',
      },
      2026
    )

    expect(months).toHaveLength(12)
    expect(Object.entries(months[0])).toEqual([['2026-01-17', 'Clásico']])
    expect(Object.entries(months[2])).toEqual([
      ['2026-03-02', 'Flight out'],
      ['2026-03-14', 'Six Nations'],
    ])
    expect(Object.entries(months[11])).toEqual([['2026-12-31', 'Hogmanay']])
    expect(months[1]).toEqual({})
  })

  it('leaves out notes from other years', () => {
    const months = groupNotesByMonth(
      { '2025-12-31': 'Last year', '2027-01-01': 'Next year' },
      2026
    )

    expect(months.every((month) => Object.keys(month).length === 0)).toBe(true)
  })
})

describe('mergeDayNotes', () => {
  it('takes the change from whichever side made it', () => {
    const base = { [D1]: 'Paris', [D2]: 'Flight' }
    const local = { [D1]: 'Paris, Louvre', [D2]: 'Flight' }
    const remote = { [D1]: 'Paris' }

    expect(mergeDayNotes(base, local, remote)).toEqual({
      [D1]: 'Paris, Louvre',
    })
  })

  it('keeps this device’s note when both sides changed a day', () => {
    expect(
      mergeDayNotes({ [D1]: 'Paris' }, { [D1]: 'Lyon' }, { [D1]: 'Nice' })
    ).toEqual({ [D1]: 'Lyon' })
  })

  it('keeps a note this device added when the other side removed the day’s old one', () => {
    expect(mergeDayNotes({ [D1]: 'Paris' }, { [D1]: 'Lyon' }, {})).toEqual({
      [D1]: 'Lyon',
    })
  })
})

describe('sameDayNotes', () => {
  it('compares days and text', () => {
    expect(sameDayNotes({ [D1]: 'a' }, { [D1]: 'a' })).toBe(true)
    expect(sameDayNotes({ [D1]: 'a' }, { [D1]: 'b' })).toBe(false)
    expect(sameDayNotes({ [D1]: 'a' }, { [D2]: 'a' })).toBe(false)
    expect(sameDayNotes({}, { [D1]: 'a' })).toBe(false)
  })
})

describe('day notes storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('saves and loads notes', () => {
    saveDayNotes({ [D1]: 'Paris' })
    expect(loadDayNotes()).toEqual({ [D1]: 'Paris' })

    clearDayNotes()
    expect(loadDayNotes()).toEqual({})
  })

  it('removes the stored copy when the last note goes', () => {
    saveDayNotes({ [D1]: 'Paris' })
    saveDayNotes({})
    expect(localStorage.getItem('yearly-day-notes')).toBeNull()
  })

  it('ignores stored notes that don’t look right', () => {
    localStorage.setItem('yearly-day-notes', JSON.stringify({ tomorrow: 'x' }))
    expect(loadDayNotes()).toEqual({})

    localStorage.setItem('yearly-day-notes', '{')
    expect(loadDayNotes()).toEqual({})
  })
})
