export const MAX_GIFT_DAYS = 366

const DAY_MS = 86_400_000

export function creditExpiresAt(lastDay: string): Date {
  return new Date(Date.parse(`${lastDay}T00:00:00Z`) + DAY_MS)
}

export function lastDayOf(expiresAt: string | Date): string {
  return new Date(new Date(expiresAt).getTime() - DAY_MS)
    .toISOString()
    .slice(0, 10)
}

export function utcDay(date: Date, addDays = 0): string {
  return new Date(date.getTime() + addDays * DAY_MS).toISOString().slice(0, 10)
}

export function isGiftLastDayAllowed(lastDay: string, now = new Date()) {
  const expiresAt = creditExpiresAt(lastDay)
  if (Number.isNaN(expiresAt.getTime())) return false
  return (
    expiresAt.getTime() > now.getTime() &&
    expiresAt.getTime() <= now.getTime() + (MAX_GIFT_DAYS + 1) * DAY_MS
  )
}
