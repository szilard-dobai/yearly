import { useCallback, useState } from 'react'

const STORAGE_PREFIX = 'yearly_admin_panel_open:'

function isStoredOpen(id: string) {
  try {
    return localStorage.getItem(STORAGE_PREFIX + id) === '1'
  } catch {
    return false
  }
}

export function usePanelOpen(id: string) {
  const [open, setOpenState] = useState(() => isStoredOpen(id))

  const setOpen = useCallback(
    (next: boolean) => {
      setOpenState(next)
      try {
        if (next) localStorage.setItem(STORAGE_PREFIX + id, '1')
        else localStorage.removeItem(STORAGE_PREFIX + id)
      } catch {
        // Storage can be unavailable; the panel still opens and closes for this visit
      }
    },
    [id]
  )

  return [open, setOpen] as const
}
