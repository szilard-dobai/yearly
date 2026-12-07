'use client'

import { cn } from '@/lib/utils'
import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

export default function CollapsiblePanel({
  id,
  title,
  description,
  open,
  onOpenChange,
  controls,
  busy,
  children,
}: {
  id: string
  title: string
  description: ReactNode
  open: boolean
  onOpenChange: (open: boolean) => void
  controls?: ReactNode
  busy?: boolean
  children: ReactNode
}) {
  const headingId = `${id}-heading`
  const bodyId = `${id}-body`

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={open && busy}
      className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/8 dark:bg-[#141414]"
    >
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-3',
          open && 'mb-4'
        )}
      >
        <div>
          <h2
            id={headingId}
            className="text-sm font-medium text-gray-900 dark:text-zinc-100"
          >
            <button
              type="button"
              aria-expanded={open}
              aria-controls={bodyId}
              onClick={() => onOpenChange(!open)}
              className="-m-1 inline-flex cursor-pointer items-center gap-1.5 rounded-md p-1 transition-colors hover:text-gray-600 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none dark:hover:text-zinc-300"
            >
              {title}
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  'size-4 text-gray-400 transition-transform dark:text-zinc-500',
                  !open && '-rotate-90'
                )}
              />
            </button>
          </h2>
          {open && (
            <p className="text-xs text-gray-500 dark:text-zinc-400">
              {description}
            </p>
          )}
        </div>
        {open && controls}
      </div>

      <div id={bodyId} hidden={!open}>
        {open && children}
      </div>
    </section>
  )
}
