import { MONTH_NAMES } from '@/lib/constants'
import { getCountryByCode } from '@/lib/countries'
import {
  TRACKING_EVENT_TYPES,
  type TrackingEventType,
} from '@/lib/tracking/types'

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60 * 1000],
  ['month', 30 * 24 * 60 * 60 * 1000],
  ['week', 7 * 24 * 60 * 60 * 1000],
  ['day', 24 * 60 * 60 * 1000],
  ['hour', 60 * 60 * 1000],
  ['minute', 60 * 1000],
]

const relativeTimeFormat = new Intl.RelativeTimeFormat('en', {
  numeric: 'auto',
})

export function formatRelativeTime(value: string | Date, now: number): string {
  const diff = new Date(value).getTime() - now
  for (const [unit, ms] of RELATIVE_UNITS) {
    if (Math.abs(diff) >= ms) {
      return relativeTimeFormat.format(Math.round(diff / ms), unit)
    }
  }
  return 'just now'
}

export function formatDateTime(
  value: string | Date,
  precision: 'minutes' | 'seconds' = 'minutes'
): string {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: precision === 'seconds' ? 'medium' : 'short',
  })
}

export function formatMoney(cents: number, currency: string): string {
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(cents / 100)
}

export function formatRate(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : '–'
}

export function formatVideoPack(order: {
  pack: 'year' | 'month'
  year: number
  month: number | null
}): string {
  return order.pack === 'month' && order.month !== null
    ? `${MONTH_NAMES[order.month]} ${order.year}`
    : `Year ${order.year}`
}

export function shortId(id: string): string {
  return id.slice(0, 8)
}

export function getCountryName(code: string): string {
  return getCountryByCode(code)?.name ?? code
}

export function formatLocation(
  country?: string,
  region?: string,
  fallback = 'Unknown'
): string {
  if (!country) return fallback
  return region ? `${country} / ${region}` : country
}

function summarizeValue(key: string, value: unknown): string | null {
  if (value === null || value === undefined) return null
  if (key === 'calendarData' && typeof value === 'object') {
    const visits = (value as { visits?: unknown[] }).visits
    return Array.isArray(visits) ? `${visits.length} visits` : null
  }
  if (typeof value === 'object') {
    const json = JSON.stringify(value)
    return json.length > 40 ? `${json.slice(0, 40)}…` : json
  }
  return String(value)
}

export function summarizeMetadata(
  metadata: Record<string, unknown> | undefined | null
): string {
  if (!metadata) return ''
  return Object.entries(metadata)
    .map(([key, value]) => {
      const summary = summarizeValue(key, value)
      return summary === null ? null : `${key}: ${summary}`
    })
    .filter(Boolean)
    .join(' · ')
}

export const EVENT_GROUPS = [
  'pages',
  'calendar',
  'exports',
  'videos',
  'feedback',
  'reminder',
  'accounts',
  'trips',
  'badges',
  'map',
  'recap',
] as const

export type EventGroup = (typeof EVENT_GROUPS)[number] | 'other'

export const EVENT_GROUP_LABELS: Record<EventGroup, string> = {
  pages: 'Pages',
  calendar: 'Calendar',
  exports: 'Image exports',
  videos: 'Videos',
  feedback: 'Feedback and survey',
  reminder: 'Year-end reminder',
  accounts: 'Accounts',
  trips: 'Trips',
  badges: 'Badges',
  map: 'World map',
  recap: 'Year recap',
  other: 'Other',
}

const EVENT_GROUP_BY_TYPE: Record<
  TrackingEventType,
  (typeof EVENT_GROUPS)[number]
> = {
  homepage_view: 'pages',
  create_page_view: 'pages',
  not_found_page_view: 'pages',
  homepage_cta_click: 'pages',
  not_found_home_click: 'pages',
  mobile_fab_click: 'pages',
  year_changed: 'calendar',
  visit_add_attempt: 'calendar',
  visit_deleted: 'calendar',
  visit_reordered: 'calendar',
  visit_undo: 'calendar',
  calendar_reset: 'calendar',
  image_export_click: 'exports',
  image_download_click: 'exports',
  statistics_export_click: 'exports',
  monthly_export_click: 'exports',
  map_export_click: 'exports',
  animated_video_preview_open: 'videos',
  animated_video_buy_click: 'videos',
  animated_video_waitlist_join: 'videos',
  animated_video_waitlist_leave: 'videos',
  animated_video_sign_in_shown: 'videos',
  animated_video_checkout_opened: 'videos',
  animated_video_free_claimed: 'videos',
  animated_video_ready: 'videos',
  animated_video_saved: 'videos',
  animated_video_failed: 'videos',
  animated_video_checkout_back: 'videos',
  animated_video_update_requested: 'videos',
  feedback_prompt_shown: 'feedback',
  feedback_prompt_dismissed: 'feedback',
  feedback_dialog_open: 'feedback',
  feedback_submitted: 'feedback',
  acquisition_survey_shown: 'feedback',
  acquisition_survey_answered: 'feedback',
  acquisition_survey_dismissed: 'feedback',
  year_end_reminder_open: 'reminder',
  year_end_reminder_shown: 'reminder',
  year_end_reminder_calendar_add: 'reminder',
  year_end_reminder_email_submit: 'reminder',
  year_end_reminder_email_turn_off: 'reminder',
  account_prompt_shown: 'accounts',
  account_prompt_click: 'accounts',
  account_prompt_dismissed: 'accounts',
  sign_in_code_sent: 'accounts',
  sign_in_google_click: 'accounts',
  sign_in_completed: 'accounts',
  account_calendar_linked: 'accounts',
  sign_out: 'accounts',
  account_deleted: 'accounts',
  trip_countdown_shown: 'trips',
  travel_nudge_shown: 'trips',
  travel_nudge_plan_click: 'trips',
  year_compare_open: 'trips',
  badges_open: 'badges',
  badge_unlocked: 'badges',
  badges_teaser_click: 'badges',
  map_view_change: 'map',
  map_teaser_click: 'map',
  day_note_added: 'trips',
  day_note_removed: 'trips',
  day_note_teaser_click: 'trips',
  recap_open: 'recap',
  recap_complete: 'recap',
  recap_save: 'recap',
  recap_teaser_click: 'recap',
}

export function getEventGroup(type: string): EventGroup {
  return Object.hasOwn(EVENT_GROUP_BY_TYPE, type)
    ? EVENT_GROUP_BY_TYPE[type as TrackingEventType]
    : 'other'
}

export const EVENT_TYPES_BY_GROUP = EVENT_GROUPS.map((group) => ({
  group,
  types: TRACKING_EVENT_TYPES.filter(
    (type) => EVENT_GROUP_BY_TYPE[type] === group
  ),
}))

export const EVENT_LABELS: Record<TrackingEventType, string> = {
  homepage_view: 'Homepage viewed',
  create_page_view: 'Create page viewed',
  not_found_page_view: '404 page viewed',
  homepage_cta_click: 'Homepage CTA clicked',
  not_found_home_click: '404 home link clicked',
  year_changed: 'Year changed',
  visit_add_attempt: 'Visit add attempted',
  visit_deleted: 'Visit deleted',
  visit_reordered: 'Visits reordered',
  visit_undo: 'Change undone',
  calendar_reset: 'Calendar reset',
  image_export_click: 'Calendar export clicked',
  image_download_click: 'Image download clicked',
  statistics_export_click: 'Statistics export clicked',
  monthly_export_click: 'Month export clicked',
  mobile_fab_click: 'Mobile menu opened',
  feedback_prompt_shown: 'Feedback prompt shown',
  feedback_prompt_dismissed: 'Feedback prompt dismissed',
  feedback_dialog_open: 'Feedback form opened',
  feedback_submitted: 'Feedback submitted',
  acquisition_survey_shown: 'Source survey shown',
  acquisition_survey_answered: 'Source survey answered',
  acquisition_survey_dismissed: 'Source survey dismissed',
  animated_video_preview_open: 'Video preview opened',
  animated_video_buy_click: 'Video buy clicked',
  animated_video_waitlist_join: 'Video waitlist joined',
  animated_video_waitlist_leave: 'Video waitlist left',
  animated_video_sign_in_shown: 'Video sign-in shown',
  animated_video_checkout_opened: 'Video checkout opened',
  animated_video_free_claimed: 'Free video claimed',
  animated_video_ready: 'Videos ready',
  animated_video_saved: 'Video saved',
  animated_video_failed: 'Video purchase failed',
  animated_video_checkout_back: 'Video checkout left with the back arrow',
  animated_video_update_requested: 'Video update requested',
  year_end_reminder_open: 'Year-end reminder opened',
  year_end_reminder_shown: 'Year-end reminder shown',
  year_end_reminder_calendar_add: 'Year-end reminder added to calendar',
  year_end_reminder_email_submit: 'Year-end reminder email added',
  year_end_reminder_email_turn_off: 'Year-end reminder email turned off',
  account_prompt_shown: 'Account prompt shown',
  account_prompt_click: 'Account prompt clicked',
  account_prompt_dismissed: 'Account prompt dismissed',
  sign_in_code_sent: 'Sign-in code sent',
  sign_in_google_click: 'Google sign-in started',
  sign_in_completed: 'Signed in with a code',
  account_calendar_linked: 'Device linked to an account',
  sign_out: 'Signed out',
  account_deleted: 'Account deleted',
  trip_countdown_shown: 'Trip countdown shown',
  travel_nudge_shown: 'Travel nudge shown',
  travel_nudge_plan_click: 'Travel nudge: plan a trip',
  badges_open: 'Badges opened',
  badge_unlocked: 'Badge unlocked',
  badges_teaser_click: 'Badges teaser: sign in',
  year_compare_open: 'Year comparison opened',
  map_view_change: 'World map view changed',
  map_export_click: 'Map export clicked',
  map_teaser_click: 'World map teaser: sign in',
  day_note_added: 'Day note added',
  day_note_removed: 'Day note removed',
  day_note_teaser_click: 'Day note teaser: sign in',
  recap_open: 'Recap opened',
  recap_complete: 'Recap watched to the end',
  recap_save: 'Recap clips saved',
  recap_teaser_click: 'Recap teaser: sign in',
}

export function getEventLabel(type: string): string {
  if (Object.hasOwn(EVENT_LABELS, type)) {
    return EVENT_LABELS[type as TrackingEventType]
  }
  const words = type.split('_').filter(Boolean).join(' ')
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : type
}
