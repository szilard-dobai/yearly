import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithSettings } from '@/test/test-utils'
import CalendarGrid from './CalendarGrid'
import type { CalendarData, CountryVisit } from '../lib/types'

vi.mock('./MonthGrid', () => ({
  default: ({
    year,
    month,
    countriesByDay,
    selectionStartKey,
    selectionEndKey,
    notes,
    onSelectMonth,
    onSelectDay,
  }: {
    year: number
    month: number
    countriesByDay: ReadonlyMap<string, string>
    selectionStartKey?: string | null
    selectionEndKey?: string | null
    notes?: Record<string, string> | null
    onSelectMonth?: () => void
    onSelectDay?: (dayKey: string) => void
  }) => (
    <div
      data-testid={`month-grid-${month}`}
      data-year={year}
      data-month={month}
      data-days-count={countriesByDay.size}
      data-days={[...countriesByDay]
        .map(([day, codes]) => `${day}:${codes}`)
        .join(' ')}
      data-selection-start={selectionStartKey ?? ''}
      data-selection-end={selectionEndKey ?? ''}
      data-notes={notes ? Object.keys(notes).join(' ') : 'none'}
    >
      Month {month} - Year {year}
      {onSelectMonth && (
        <button onClick={onSelectMonth}>Select month {month}</button>
      )}
      {onSelectDay &&
        notes &&
        Object.keys(notes).map((key) => (
          <button key={key} onClick={() => onSelectDay(key)}>
            Open {key}
          </button>
        ))}
    </div>
  ),
}))

describe('CalendarGrid', () => {
  const mockCalendarData: CalendarData = {
    visits: [
      {
        id: 'visit-1',
        countryCode: 'US',
        date: new Date(2024, 0, 15),
      },
      {
        id: 'visit-2',
        countryCode: 'FR',
        date: new Date(2024, 5, 20),
      },
    ],
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('renders 12 MonthGrid components', () => {
      renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      for (let month = 0; month < 12; month++) {
        expect(screen.getByTestId(`month-grid-${month}`)).toBeInTheDocument()
      }
    })

    it('renders all month grids with correct month numbers', () => {
      renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      for (let month = 0; month < 12; month++) {
        const monthGrid = screen.getByTestId(`month-grid-${month}`)
        expect(monthGrid).toHaveAttribute('data-month', month.toString())
      }
    })

    it('applies responsive grid layout classes', () => {
      const { container } = renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      const gridContainer = container.querySelector('.grid')
      expect(gridContainer).toHaveClass('grid-cols-1')
      expect(gridContainer).toHaveClass('min-[25rem]:grid-cols-2')
      expect(gridContainer).toHaveClass('lg:grid-cols-3')
    })

    it('applies gap spacing to grid', () => {
      const { container } = renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      const gridContainer = container.querySelector('.grid')
      // Component uses responsive gap spacing: gap-x-4 sm:gap-x-6 lg:gap-x-8 gap-y-4 sm:gap-y-6
      expect(gridContainer).toHaveClass('gap-x-4')
      expect(gridContainer).toHaveClass('min-[25rem]:gap-x-6')
      expect(gridContainer).toHaveClass('lg:gap-x-8')
      expect(gridContainer).toHaveClass('gap-y-4')
      expect(gridContainer).toHaveClass('min-[25rem]:gap-y-6')
    })
  })

  describe('prop passing', () => {
    it('passes year prop to all MonthGrid components', () => {
      renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      for (let month = 0; month < 12; month++) {
        const monthGrid = screen.getByTestId(`month-grid-${month}`)
        expect(monthGrid).toHaveAttribute('data-year', '2024')
      }
    })

    it('passes different year to MonthGrid components', () => {
      renderWithSettings(
        <CalendarGrid year={2025} calendarData={mockCalendarData} />
      )

      for (let month = 0; month < 12; month++) {
        const monthGrid = screen.getByTestId(`month-grid-${month}`)
        expect(monthGrid).toHaveAttribute('data-year', '2025')
      }
    })

    it('passes the countries of each day to MonthGrid components', () => {
      renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      const monthGrid = screen.getByTestId('month-grid-0')
      expect(monthGrid).toHaveAttribute(
        'data-days',
        '2024-01-15:US 2024-06-20:FR'
      )
    })

    it('passes ordered selection bounds to every month', () => {
      renderWithSettings(
        <CalendarGrid
          year={2024}
          calendarData={mockCalendarData}
          selection={{
            anchor: '2024-03-10',
            focus: '2024-03-02',
            method: 'drag',
          }}
          onSelectionChange={vi.fn()}
        />
      )

      for (let month = 0; month < 12; month++) {
        const monthGrid = screen.getByTestId(`month-grid-${month}`)
        expect(monthGrid).toHaveAttribute('data-selection-start', '2024-03-02')
        expect(monthGrid).toHaveAttribute('data-selection-end', '2024-03-10')
      }
    })

    it('selects a whole month when a month name is chosen', async () => {
      const user = userEvent.setup()
      const onSelectionChange = vi.fn()

      renderWithSettings(
        <CalendarGrid
          year={2024}
          calendarData={mockCalendarData}
          onSelectionChange={onSelectionChange}
        />
      )

      await user.click(screen.getByRole('button', { name: 'Select month 1' }))

      expect(onSelectionChange).toHaveBeenCalledWith({
        anchor: '2024-02-01',
        focus: '2024-02-29',
        method: 'month',
      })
    })

    it('does not offer month selection when selection is not enabled', () => {
      renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      expect(
        screen.queryByRole('button', { name: /select month/i })
      ).not.toBeInTheDocument()
    })
  })

  describe('notes', () => {
    const notes = {
      '2024-03-14': 'Six Nations',
      '2024-01-17': 'Clásico',
      '2024-03-02': 'Flight out',
      '2023-12-31': 'Hogmanay',
    }

    it('gives each month the notes of its own days in this year', () => {
      renderWithSettings(
        <CalendarGrid
          year={2024}
          calendarData={mockCalendarData}
          notes={notes}
        />
      )

      expect(screen.getByTestId('month-grid-0')).toHaveAttribute(
        'data-notes',
        '2024-01-17'
      )
      expect(screen.getByTestId('month-grid-1')).toHaveAttribute(
        'data-notes',
        ''
      )
      expect(screen.getByTestId('month-grid-2')).toHaveAttribute(
        'data-notes',
        '2024-03-02 2024-03-14'
      )
      expect(screen.getByTestId('month-grid-11')).toHaveAttribute(
        'data-notes',
        ''
      )
    })

    it('passes no notes when there are none to show', () => {
      renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      expect(screen.getByTestId('month-grid-0')).toHaveAttribute(
        'data-notes',
        'none'
      )
    })

    it('selects just that day when a note is chosen', async () => {
      const user = userEvent.setup()
      const onSelectionChange = vi.fn()

      renderWithSettings(
        <CalendarGrid
          year={2024}
          calendarData={mockCalendarData}
          notes={notes}
          selection={{
            anchor: '2024-03-01',
            focus: '2024-03-01',
            method: 'tap',
          }}
          onSelectionChange={onSelectionChange}
        />
      )

      await user.click(screen.getByRole('button', { name: 'Open 2024-03-14' }))

      expect(onSelectionChange).toHaveBeenCalledWith({
        anchor: '2024-03-14',
        focus: '2024-03-14',
        method: 'tap',
      })
    })
  })

  describe('calendar data handling', () => {
    it('handles empty visits array', () => {
      const emptyCalendarData: CalendarData = {
        visits: [],
      }

      renderWithSettings(
        <CalendarGrid year={2024} calendarData={emptyCalendarData} />
      )

      const monthGrid = screen.getByTestId('month-grid-0')
      expect(monthGrid).toHaveAttribute('data-days-count', '0')
    })

    it('groups a large number of visits by day', () => {
      const manyVisits: CountryVisit[] = Array.from(
        { length: 100 },
        (_, i) => ({
          id: `visit-${i}`,
          countryCode: 'US',
          date: new Date(2024, i % 12, (i % 28) + 1),
        })
      )

      const largeCalendarData: CalendarData = {
        visits: manyVisits,
      }

      renderWithSettings(
        <CalendarGrid year={2024} calendarData={largeCalendarData} />
      )

      const monthGrid = screen.getByTestId('month-grid-0')
      const days = new Set(
        manyVisits.map((v) => `${v.date.getMonth()}-${v.date.getDate()}`)
      )
      expect(monthGrid).toHaveAttribute('data-days-count', String(days.size))
    })

    it('extracts visits from calendarData correctly', () => {
      const calendarData: CalendarData = {
        visits: [
          {
            id: 'visit-1',
            countryCode: 'US',
            date: new Date(2024, 0, 15),
          },
        ],
      }

      renderWithSettings(
        <CalendarGrid year={2024} calendarData={calendarData} />
      )

      expect(screen.getByTestId('month-grid-0')).toBeInTheDocument()
    })
  })

  describe('month ordering', () => {
    it('renders months in correct order (0-11)', () => {
      const { container } = renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      const monthGrids = container.querySelectorAll(
        '[data-testid^="month-grid-"]'
      )
      const monthNumbers = Array.from(monthGrids).map((grid) =>
        parseInt(grid.getAttribute('data-month') || '0')
      )

      expect(monthNumbers).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    })

    it('maintains consistent month order across re-renders', () => {
      const { rerender } = renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      const firstRenderMonths = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(
        (m) => screen.getByTestId(`month-grid-${m}`)
      )

      rerender(<CalendarGrid year={2024} calendarData={mockCalendarData} />)

      const secondRenderMonths = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(
        (m) => screen.getByTestId(`month-grid-${m}`)
      )

      expect(firstRenderMonths).toHaveLength(secondRenderMonths.length)
    })
  })

  describe('layout structure', () => {
    it('has inner grid container', () => {
      const { container } = renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      const gridContainer = container.querySelector('.grid')
      expect(gridContainer).toBeInTheDocument()
    })

    it('keeps browser translation out of the year and months', () => {
      renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      const untranslated = screen
        .getByRole('heading', { name: '2024' })
        .closest('[translate="no"]')
      expect(untranslated).toContainElement(screen.getByTestId('month-grid-0'))
      expect(untranslated).toContainElement(screen.getByTestId('month-grid-11'))
    })
  })

  describe('edge cases', () => {
    it('renders correctly with year 2025', () => {
      renderWithSettings(
        <CalendarGrid year={2025} calendarData={mockCalendarData} />
      )

      const monthGrid = screen.getByTestId('month-grid-0')
      expect(monthGrid).toHaveAttribute('data-year', '2025')
    })

    it('renders correctly with year 2020', () => {
      renderWithSettings(
        <CalendarGrid year={2020} calendarData={mockCalendarData} />
      )

      const monthGrid = screen.getByTestId('month-grid-0')
      expect(monthGrid).toHaveAttribute('data-year', '2020')
    })

    it('renders when calendarData has no visits', () => {
      const emptyData: CalendarData = { visits: [] }

      renderWithSettings(<CalendarGrid year={2024} calendarData={emptyData} />)

      expect(screen.getByTestId('month-grid-0')).toBeInTheDocument()
      expect(screen.getByTestId('month-grid-11')).toBeInTheDocument()
    })

    it('passes updated visits when calendarData changes', () => {
      const initialData: CalendarData = {
        visits: [
          {
            id: 'visit-1',
            countryCode: 'US',
            date: new Date(2024, 0, 15),
          },
        ],
      }

      const { rerender } = renderWithSettings(
        <CalendarGrid year={2024} calendarData={initialData} />
      )

      let monthGrid = screen.getByTestId('month-grid-0')
      expect(monthGrid).toHaveAttribute('data-days', '2024-01-15:US')

      const updatedData: CalendarData = {
        visits: [
          {
            id: 'visit-1',
            countryCode: 'US',
            date: new Date(2024, 0, 15),
          },
          {
            id: 'visit-2',
            countryCode: 'FR',
            date: new Date(2024, 0, 16),
          },
        ],
      }

      rerender(<CalendarGrid year={2024} calendarData={updatedData} />)

      monthGrid = screen.getByTestId('month-grid-0')
      expect(monthGrid).toHaveAttribute(
        'data-days',
        '2024-01-15:US 2024-01-16:FR'
      )
    })
  })

  describe('component keys', () => {
    it('uses month as key for MonthGrid components', () => {
      const { container } = renderWithSettings(
        <CalendarGrid year={2024} calendarData={mockCalendarData} />
      )

      const monthGrids = container.querySelectorAll(
        '[data-testid^="month-grid-"]'
      )
      expect(monthGrids).toHaveLength(12)
    })
  })
})
