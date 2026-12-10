import { getMonthData } from '../lib/calendar'
import {
  DAYS_OF_WEEK,
  MONTH_NAMES,
  MONTH_NAMES_SHORT,
  WEEKDAY_LETTERS,
} from '../lib/constants'
import { useSettings } from '@/lib/contexts/SettingsContext'
import type { DayNotes } from '@/lib/day-notes'
import { toDayKey } from '@/lib/selection'
import DateCell from './DateCell'
import MonthNotes from './MonthNotes'
import { Download } from 'lucide-react'

interface MonthGridProps {
  year: number
  month: number
  countriesByDay: ReadonlyMap<string, string>
  notes?: DayNotes | null
  selectionStartKey?: string | null
  selectionEndKey?: string | null
  focusKey?: string | null
  onSelectMonth?: () => void
  onSelectDay?: (dayKey: string) => void
  onExport?: () => void
}

export default function MonthGrid({
  year,
  month,
  countriesByDay,
  notes = null,
  selectionStartKey = null,
  selectionEndKey = null,
  focusKey = null,
  onSelectMonth,
  onSelectDay,
  onExport,
}: MonthGridProps) {
  const { settings } = useSettings()
  const weeks = getMonthData(year, month, settings.weekStartsOn)
  const weekdays = Array.from(
    { length: 7 },
    (_, i) => (settings.weekStartsOn + i) % 7
  )

  return (
    <section
      className="space-y-1 sm:space-y-2"
      aria-labelledby={`month-${year}-${month}`}
    >
      <div className="flex items-center gap-1 group/month-header">
        <h3
          id={`month-${year}-${month}`}
          className="text-base sm:text-xl font-bold text-gray-900 dark:text-zinc-100 mb-1 sm:mb-2 ps-1 sm:ps-3 lg:ps-4"
        >
          {onSelectMonth ? (
            <button
              type="button"
              onClick={onSelectMonth}
              className="cursor-pointer rounded-sm outline-none transition-colors hover:text-red-500 focus-visible:ring-2 focus-visible:ring-red-500/60"
              aria-label={`Select all of ${MONTH_NAMES[month]}`}
            >
              {MONTH_NAMES_SHORT[month]}
            </button>
          ) : (
            MONTH_NAMES_SHORT[month]
          )}
        </h3>
        {onExport && (
          <button
            onClick={onExport}
            className="hidden sm:flex opacity-0 group-hover/month-header:opacity-100 transition-opacity items-center justify-center size-5 sm:size-6 rounded text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300 cursor-pointer mb-1 sm:mb-2"
            aria-label={`Download ${MONTH_NAMES_SHORT[month]} as image`}
          >
            <Download className="size-3 sm:size-4" />
          </button>
        )}
      </div>

      <div
        className="space-y-0"
        role="grid"
        aria-label={`${MONTH_NAMES_SHORT[month]} ${year} calendar`}
      >
        {settings.showWeekdays && (
          <div className="grid grid-cols-7 gap-0" role="row">
            {weekdays.map((day) => (
              <span
                key={day}
                role="columnheader"
                aria-label={DAYS_OF_WEEK.find((d) => d.value === day)?.label}
                className="pb-0.5 text-center text-[10px] font-medium text-gray-400 sm:text-xs dark:text-zinc-500"
              >
                {WEEKDAY_LETTERS[day]}
              </span>
            ))}
          </div>
        )}
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="grid grid-cols-7 gap-0" role="row">
            {week.map((date, dayIndex) => {
              const key = date ? toDayKey(date) : null
              const selected =
                key !== null &&
                selectionStartKey !== null &&
                selectionEndKey !== null &&
                key >= selectionStartKey &&
                key <= selectionEndKey
              const isStart = selected && key === selectionStartKey
              const isEnd = selected && key === selectionEndKey
              return (
                <DateCell
                  key={dayIndex}
                  date={date}
                  countries={key ? countriesByDay.get(key) : undefined}
                  selected={selected}
                  selectionEdge={isStart || isEnd}
                  roundStart={
                    isStart || dayIndex === 0 || week[dayIndex - 1] === null
                  }
                  roundEnd={
                    isEnd || dayIndex === 6 || week[dayIndex + 1] === null
                  }
                  tabbable={key !== null && key === focusKey}
                  hasNote={
                    key !== null && notes !== null && Object.hasOwn(notes, key)
                  }
                />
              )
            })}
          </div>
        ))}
      </div>

      {settings.showNotes && notes && Object.keys(notes).length > 0 && (
        <MonthNotes
          monthName={MONTH_NAMES[month]}
          notes={notes}
          onSelectDay={onSelectDay}
        />
      )}
    </section>
  )
}
