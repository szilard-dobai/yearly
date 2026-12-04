export const RECAP_PARAM = 'recap'

export function recapSignInHref(year: number) {
  return `/sign-in?next=${encodeURIComponent(`/create?${RECAP_PARAM}=${year}`)}`
}

export function readRecapParam(search: string): number | null {
  const value = new URLSearchParams(search).get(RECAP_PARAM)
  if (!value || !/^\d{4}$/.test(value)) return null
  return Number(value)
}

export function removeRecapParam(win: Window = window) {
  const url = new URL(win.location.href)
  if (!url.searchParams.has(RECAP_PARAM)) return
  url.searchParams.delete(RECAP_PARAM)
  win.history.replaceState(
    win.history.state,
    '',
    `${url.pathname}${url.search}${url.hash}`
  )
}
