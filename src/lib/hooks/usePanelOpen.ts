import { useCallback, useState } from 'react'

const STORAGE_PREFIX = 'yearly_admin_panel_closed:'

function isStoredClosed(id: string) {
  try {
    return localStorage.getItem(STORAGE_PREFIX + id) === '1'
  } catch {
    return false
  }
}

export function usePanelOpen(id: string) {
  const [open, setOpenState] = useState(() => !isStoredClosed(id))

  const setOpen = useCallback(
    (next: boolean) => {
      setOpenState(next)
      try {
        if (next) localStorage.removeItem(STORAGE_PREFIX + id)
        else localStorage.setItem(STORAGE_PREFIX + id, '1')
      } catch {
        // Storage can be unavailable; the panel still opens and closes for this visit
      }
    },
    [id]
  )

  return [open, setOpen] as const
}
