import { screen, within } from '@testing-library/react'
import { renderWithSettings } from '@/test/test-utils'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as calendar from '../lib/calendar'
import type { CountryVisit } from '../lib/types'
import MonthGrid from './MonthGrid'

vi.mock('./DateCell', () => ({
  default: ({
    date,
    countries,
    selected,
    selectionEdge,
    roundStart,
    roundEnd,
    hasNote,
  }: {
    date: Date | null
    countries?: string
    selected?: boolean
    selectionEdge?: boolean
    roundStart?: boolean
    roundEnd?: boolean
    hasNote?: boolean
  }) => (
    <div
      data-testid={date ? `date-cell-${date.getDate()}` : 'date-cell-null'}
      data-date={date?.toISOString()}
      data-countries={countries ?? ''}
      data-selected={String(Boolean(selected))}
      data-edge={String(Boolean(selectionEdge))}
      data-round-start={String(Boolean(roundStart))}
      data-round-end={String(Boolean(roundEnd))}
      data-has-note={String(Boolean(hasNote))}
    >
      {date ? date.getDate() : 'empty'}
    </div>
  ),
}))

vi.mock('../lib/calendar', async () => {
  const actual = await vi.importActual('../lib/calendar')
  return {
    ...actual,
    getMonthData: vi.fn(),
  }
})

describe('MonthGrid', () => {
  const mockVisits: CountryVisit[] = [
    {
      id: 'visit-1',
      countryCode: 'US',
      date: new Date(2024, 0, 15),
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  function showNotes() {
    localStorage.setItem(
      'countries-in-year-settings',
      JSON.stringify({ showNotes: true })
    )
  }

  function showWeekdays(weekStartsOn: number) {
    localStorage.setItem(
      'countries-in-year-settings',
      JSON.stringify({ showWeekdays: true, weekStartsOn })
    )
  }

  describe('rendering', () => {
    it('renders month name and year', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      expect(screen.getByText('Jan')).toBeInTheDocument()
    })

    it('renders correct month names for all months', () => {
      const months = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ]

      months.forEach((monthName, index) => {
        vi.mocked(calendar.getMonthData).mockReturnValue([])

        const { unmount } = renderWithSettings(
          <MonthGrid
            year={2024}
            month={index}
            countriesByDay={calendar.countriesByDay([])}
          />
        )

        expect(screen.getByText(monthName)).toBeInTheDocument()
        unmount()
      })
    })

    it('leaves out the weekday letters unless the setting is on', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      expect(screen.queryAllByRole('columnheader')).toHaveLength(0)
    })

    it.each([
      [1, 'MTWTFSS'],
      [0, 'SMTWTFS'],
      [6, 'SSMTWTF'],
    ])(
      'shows the weekday letters in week order when the week starts on day %i',
      async (weekStartsOn, letters) => {
        showWeekdays(weekStartsOn)
        vi.mocked(calendar.getMonthData).mockReturnValue([])

        renderWithSettings(
          <MonthGrid
            year={2024}
            month={0}
            countriesByDay={calendar.countriesByDay(mockVisits)}
          />
        )

        const headers = await screen.findAllByRole('columnheader')
        expect(headers.map((header) => header.textContent).join('')).toBe(
          letters
        )
      }
    )

    it('renders correct number of weeks', () => {
      const mockWeeks = [
        [
          null,
          new Date(2024, 0, 1),
          new Date(2024, 0, 2),
          null,
          null,
          null,
          null,
        ],
        [
          new Date(2024, 0, 7),
          new Date(2024, 0, 8),
          null,
          null,
          null,
          null,
          null,
        ],
        [
          new Date(2024, 0, 14),
          new Date(2024, 0, 15),
          null,
          null,
          null,
          null,
          null,
        ],
      ]
      vi.mocked(calendar.getMonthData).mockReturnValue(mockWeeks)

      const { container } = renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      const weekRows = container.querySelectorAll('[role="row"]')
      expect(weekRows).toHaveLength(3) // Only 3 week rows, no header row
    })

    it('renders DateCell components for each day', () => {
      const mockWeeks = [
        [
          null,
          new Date(2024, 0, 1),
          new Date(2024, 0, 2),
          new Date(2024, 0, 3),
          new Date(2024, 0, 4),
          new Date(2024, 0, 5),
          new Date(2024, 0, 6),
        ],
      ]
      vi.mocked(calendar.getMonthData).mockReturnValue(mockWeeks)

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      expect(screen.getByTestId('date-cell-null')).toBeInTheDocument()
      expect(screen.getByTestId('date-cell-1')).toBeInTheDocument()
      expect(screen.getByTestId('date-cell-2')).toBeInTheDocument()
      expect(screen.getByTestId('date-cell-3')).toBeInTheDocument()
      expect(screen.getByTestId('date-cell-4')).toBeInTheDocument()
      expect(screen.getByTestId('date-cell-5')).toBeInTheDocument()
      expect(screen.getByTestId('date-cell-6')).toBeInTheDocument()
    })
  })

  describe('prop passing', () => {
    it("passes each DateCell only its own day's countries", () => {
      const mockWeeks = [[new Date(2024, 0, 15), new Date(2024, 0, 16)]]
      vi.mocked(calendar.getMonthData).mockReturnValue(mockWeeks)

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      expect(screen.getByTestId('date-cell-15')).toHaveAttribute(
        'data-countries',
        'US'
      )
      expect(screen.getByTestId('date-cell-16')).toHaveAttribute(
        'data-countries',
        ''
      )
    })

    it('marks the days that have a note', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([
        [
          new Date(2024, 0, 1),
          new Date(2024, 0, 2),
          null,
          null,
          null,
          null,
          null,
        ],
      ])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
          notes={{ '2024-01-02': 'Ski pass' }}
        />
      )

      expect(screen.getByTestId('date-cell-1')).toHaveAttribute(
        'data-has-note',
        'false'
      )
      expect(screen.getByTestId('date-cell-2')).toHaveAttribute(
        'data-has-note',
        'true'
      )
    })

    it('marks days inside the selection and rounds the band ends', () => {
      const week = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, i + 1))
      vi.mocked(calendar.getMonthData).mockReturnValue([week])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
          selectionStartKey="2024-01-02"
          selectionEndKey="2024-01-04"
        />
      )

      const cell = (day: number) => screen.getByTestId(`date-cell-${day}`)
      expect(cell(1)).toHaveAttribute('data-selected', 'false')
      expect(cell(2)).toHaveAttribute('data-selected', 'true')
      expect(cell(2)).toHaveAttribute('data-edge', 'true')
      expect(cell(2)).toHaveAttribute('data-round-start', 'true')
      expect(cell(3)).toHaveAttribute('data-selected', 'true')
      expect(cell(3)).toHaveAttribute('data-edge', 'false')
      expect(cell(3)).toHaveAttribute('data-round-start', 'false')
      expect(cell(3)).toHaveAttribute('data-round-end', 'false')
      expect(cell(4)).toHaveAttribute('data-edge', 'true')
      expect(cell(4)).toHaveAttribute('data-round-end', 'true')
      expect(cell(5)).toHaveAttribute('data-selected', 'false')
    })

    it('rounds the band at the edges of a week row', () => {
      const week = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, i + 1))
      vi.mocked(calendar.getMonthData).mockReturnValue([week])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
          selectionStartKey="2023-12-20"
          selectionEndKey="2024-02-10"
        />
      )

      expect(screen.getByTestId('date-cell-1')).toHaveAttribute(
        'data-round-start',
        'true'
      )
      expect(screen.getByTestId('date-cell-1')).toHaveAttribute(
        'data-edge',
        'false'
      )
      expect(screen.getByTestId('date-cell-7')).toHaveAttribute(
        'data-round-end',
        'true'
      )
    })

    it('selects the whole month from the month name', async () => {
      const user = userEvent.setup()
      const onSelectMonth = vi.fn()
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={2}
          countriesByDay={calendar.countriesByDay(mockVisits)}
          onSelectMonth={onSelectMonth}
        />
      )

      await user.click(
        screen.getByRole('button', { name: 'Select all of March' })
      )
      expect(onSelectMonth).toHaveBeenCalledTimes(1)
    })

    it('calls getMonthData with correct year, month, and weekStartsOn', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={5}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      expect(calendar.getMonthData).toHaveBeenCalledWith(2024, 5, 1)
    })
  })

  describe('accessibility', () => {
    it('renders section with aria-labelledby', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      const { container } = renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      const section = container.querySelector('section')
      expect(section).toHaveAttribute('aria-labelledby', 'month-2024-0')
    })

    it('month heading has correct id for aria-labelledby', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={3}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      const heading = screen.getByText('Apr')
      expect(heading).toHaveAttribute('id', 'month-2024-3')
    })

    it('grid has role="grid"', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      const { container } = renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      const grid = container.querySelector('[role="grid"]')
      expect(grid).toBeInTheDocument()
    })

    it('grid has aria-label with month and year', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      const grid = screen.getByRole('grid', { name: /jan 2024 calendar/i })
      expect(grid).toBeInTheDocument()
    })

    it('names each weekday letter in full for screen readers', async () => {
      showWeekdays(1)
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      expect(
        await screen.findByRole('columnheader', { name: 'Monday' })
      ).toHaveTextContent('M')
      expect(
        screen.getByRole('columnheader', { name: 'Thursday' })
      ).toHaveTextContent('T')
      expect(
        screen.getByRole('columnheader', { name: 'Sunday' })
      ).toHaveTextContent('S')
    })

    it('weeks have role="row"', () => {
      const mockWeeks = [
        [new Date(2024, 0, 1), null, null, null, null, null, null],
        [new Date(2024, 0, 8), null, null, null, null, null, null],
      ]
      vi.mocked(calendar.getMonthData).mockReturnValue(mockWeeks)

      const { container } = renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      const rows = container.querySelectorAll('[role="row"]')
      expect(rows).toHaveLength(2) // Only 2 week rows, no header row
    })
  })

  describe('grid layout', () => {
    it('applies correct grid layout classes', () => {
      const mockWeeks = [
        [new Date(2024, 0, 1), null, null, null, null, null, null],
      ]
      vi.mocked(calendar.getMonthData).mockReturnValue(mockWeeks)

      const { container } = renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      // Week rows have grid-cols-7 class
      const weekRow = container.querySelector('.grid-cols-7')
      expect(weekRow).toBeInTheDocument()
    })

    it('week rows have grid layout classes', () => {
      const mockWeeks = [
        [new Date(2024, 0, 1), null, null, null, null, null, null],
      ]
      vi.mocked(calendar.getMonthData).mockReturnValue(mockWeeks)

      const { container } = renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      const weekRow = container.querySelectorAll('.grid-cols-7')[0]
      expect(weekRow).toBeInTheDocument()
    })
  })

  describe('weekStartsOn from context', () => {
    it('should use weekStartsOn from settings context', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={5}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      // Default value is 1 (Monday)
      expect(calendar.getMonthData).toHaveBeenCalledWith(2024, 5, 1)
    })

    it('should use default weekStartsOn=1 when not provided', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={5}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      expect(calendar.getMonthData).toHaveBeenCalledWith(2024, 5, 1)
    })
  })

  describe('edge cases', () => {
    it('handles empty visits array', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([
        [new Date(2024, 0, 1), null, null, null, null, null, null],
      ])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay([])}
        />
      )

      expect(screen.getByText('Jan')).toBeInTheDocument()
    })

    it('handles month with many weeks', () => {
      const mockWeeks = Array.from({ length: 6 }, (_, i) => [
        new Date(2024, 0, i * 7 + 1),
        null,
        null,
        null,
        null,
        null,
        null,
      ])
      vi.mocked(calendar.getMonthData).mockReturnValue(mockWeeks)

      const { container } = renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      const rows = container.querySelectorAll('[role="row"]')
      expect(rows).toHaveLength(6) // 6 week rows, no header row
    })

    it('handles different years', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2025}
          month={11}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      expect(screen.getByText('Dec')).toBeInTheDocument()
    })

    it('handles month with all null dates in first week', () => {
      const mockWeeks = [
        [null, null, null, null, null, null, null],
        [new Date(2024, 0, 1), null, null, null, null, null, null],
      ]
      vi.mocked(calendar.getMonthData).mockReturnValue(mockWeeks)

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
        />
      )

      // Verify the component renders without crashing
      expect(screen.getByText('Jan')).toBeInTheDocument()

      // Verify we have the grid role
      expect(screen.getByRole('grid')).toBeInTheDocument()
    })
  })

  describe('notes list', () => {
    const notes = {
      '2024-01-02': 'Ski pass pickup',
      '2024-01-15': 'Hotel: Alpenhof',
    }

    it('does not list notes when the setting is off', () => {
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
          notes={notes}
        />
      )

      expect(screen.queryByRole('list')).not.toBeInTheDocument()
      expect(screen.queryByText('Ski pass pickup')).not.toBeInTheDocument()
    })

    it('lists the month notes under the grid with their day numbers', async () => {
      showNotes()
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
          notes={notes}
        />
      )

      const list = await screen.findByRole('list', {
        name: 'Notes for January',
      })
      const items = within(list).getAllByRole('listitem')
      expect(items.map((item) => item.textContent)).toEqual([
        'January 2 Ski pass pickup',
        'January 15 Hotel: Alpenhof',
      ])
    })

    it('shows nothing extra for a month without notes', async () => {
      showNotes()
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
          notes={{}}
        />
      )

      await screen.findByRole('grid')
      expect(screen.queryByRole('list')).not.toBeInTheDocument()
    })

    it('opens the day when its note is chosen', async () => {
      showNotes()
      const user = userEvent.setup()
      const onSelectDay = vi.fn()
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
          notes={notes}
          onSelectDay={onSelectDay}
        />
      )

      await user.click(
        await screen.findByRole('button', {
          name: 'January 15 Hotel: Alpenhof',
        })
      )

      expect(onSelectDay).toHaveBeenCalledWith('2024-01-15')
    })

    it('shows notes as plain text when days cannot be selected', async () => {
      showNotes()
      vi.mocked(calendar.getMonthData).mockReturnValue([])

      renderWithSettings(
        <MonthGrid
          year={2024}
          month={0}
          countriesByDay={calendar.countriesByDay(mockVisits)}
          notes={notes}
        />
      )

      await screen.findByText('Hotel: Alpenhof')
      expect(
        screen.queryByRole('button', { name: /alpenhof/i })
      ).not.toBeInTheDocument()
    })
  })
})
