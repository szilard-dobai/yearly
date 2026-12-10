import type { DayNotes } from '@/lib/day-notes'

interface MonthNotesProps {
  monthName: string
  notes: DayNotes
  onSelectDay?: (dayKey: string) => void
}

const ROW_CLASS =
  'flex w-full gap-1.5 rounded-md px-1 py-0.5 text-start text-xs leading-snug sm:gap-2 sm:text-sm'

export default function MonthNotes({
  monthName,
  notes,
  onSelectDay,
}: MonthNotesProps) {
  return (
    <ul
      aria-label={`Notes for ${monthName}`}
      className="mt-2 space-y-0.5 border-t border-gray-200 pt-2 dark:border-white/8"
    >
      {Object.entries(notes).map(([key, text]) => {
        const content = (
          <>
            <span className="w-4 shrink-0 text-end font-semibold tabular-nums text-gray-500 sm:w-5 dark:text-zinc-400">
              <span className="sr-only">{monthName}</span>{' '}
              {Number(key.slice(8))}
            </span>{' '}
            <span className="line-clamp-2 min-w-0 wrap-anywhere text-gray-900 dark:text-zinc-100">
              {text}
            </span>
          </>
        )
        return (
          <li key={key}>
            {onSelectDay ? (
              <button
                type="button"
                onClick={() => onSelectDay(key)}
                className={`${ROW_CLASS} cursor-pointer outline-none transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-red-500/60 dark:hover:bg-white/8`}
              >
                {content}
              </button>
            ) : (
              <div className={ROW_CLASS}>{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
