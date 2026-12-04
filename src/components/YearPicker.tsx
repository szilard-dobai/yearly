'use client'

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { calendarYears } from '@/lib/calendar'
import type { YearChangeSource } from '@/lib/tracking/types'
import { cn } from '@/lib/utils'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useRef, useState, type KeyboardEvent } from 'react'

const COLUMNS = 5

const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -COLUMNS,
  ArrowDown: COLUMNS,
}

const ARROW_CLASS =
  'flex w-8 cursor-pointer items-center justify-center text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 dark:hover:bg-input/50'

interface YearPickerProps {
  year: number
  yearsWithTrips: ReadonlySet<number>
  onChange: (year: number, source: YearChangeSource) => void
}

function YearPicker({ year, yearsWithTrips, onChange }: YearPickerProps) {
  const [open, setOpen] = useState(false)
  const gridRef = useRef<HTMLDivElement>(null)
  const years = useMemo(() => calendarYears(), [])
  const firstYear = years[0]
  const lastYear = years[years.length - 1]
  const thisYear = new Date().getFullYear()

  const focusYear = (target: number) => {
    gridRef.current
      ?.querySelector<HTMLButtonElement>(`[data-year="${target}"]`)
      ?.focus()
  }

  const handleGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const focused = Number((event.target as HTMLElement).dataset.year)
    if (!focused) return

    let target: number
    if (event.key === 'Home') target = firstYear
    else if (event.key === 'End') target = lastYear
    else if (event.key in KEY_STEPS) target = focused + KEY_STEPS[event.key]
    else return

    event.preventDefault()
    focusYear(Math.min(lastYear, Math.max(firstYear, target)))
  }

  const pick = (target: number) => {
    setOpen(false)
    if (target !== year) onChange(target, 'grid')
  }

  return (
    <div
      role="group"
      aria-label="Year"
      className="flex h-9 items-stretch overflow-hidden rounded-md border border-input shadow-xs dark:bg-input/30"
    >
      <button
        type="button"
        aria-label="Previous year"
        disabled={year <= firstYear}
        onClick={() => onChange(year - 1, 'arrow')}
        className={ARROW_CLASS}
      >
        <ChevronLeft className="size-4" />
      </button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          aria-label={`Year ${year}`}
          className="flex cursor-pointer items-center gap-1 px-1.5 text-sm font-medium tabular-nums outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:hover:bg-input/50"
        >
          <span>{year}</span>
          <ChevronDown className="size-4 opacity-50" />
        </PopoverTrigger>
        <PopoverContent
          aria-label="Choose a year"
          className="max-h-(--radix-popover-content-available-height) w-auto overflow-y-auto p-2"
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            focusYear(year)
          }}
        >
          <div
            ref={gridRef}
            onKeyDown={handleGridKeyDown}
            className="grid grid-cols-5 gap-1"
          >
            {years.map((option) => {
              const selected = option === year
              const hasTrips = yearsWithTrips.has(option)
              return (
                <button
                  key={option}
                  type="button"
                  data-year={option}
                  tabIndex={selected ? 0 : -1}
                  aria-pressed={selected}
                  onClick={() => pick(option)}
                  className={cn(
                    'relative flex h-10 w-12 cursor-pointer items-center justify-center rounded-md text-sm tabular-nums outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    selected
                      ? 'bg-primary font-medium text-primary-foreground'
                      : 'hover:bg-accent hover:text-accent-foreground',
                    !selected &&
                      option === thisYear &&
                      'font-medium ring-1 ring-inset ring-border',
                    !selected && !hasTrips && 'text-muted-foreground'
                  )}
                >
                  <span>{option}</span>
                  {hasTrips && (
                    <>
                      <span
                        aria-hidden
                        className="absolute bottom-1 size-1 rounded-full bg-current"
                      />
                      <span className="sr-only">, has trips</span>
                    </>
                  )}
                </button>
              )
            })}
          </div>
        </PopoverContent>
      </Popover>
      <button
        type="button"
        aria-label="Next year"
        disabled={year >= lastYear}
        onClick={() => onChange(year + 1, 'arrow')}
        className={ARROW_CLASS}
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  )
}

export default YearPicker
