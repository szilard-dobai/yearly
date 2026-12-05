/**
 * Tracking event types for analytics
 */

import type { ContinentCode } from '@/lib/continents'
import type { ExportType } from '@/lib/feedback/types'
import type { SelectionMethod } from '@/lib/selection'
import type { TripSummary } from './trip-summary'

export const TRACKING_EVENT_TYPES = [
  'homepage_view',
  'create_page_view',
  'not_found_page_view',
  'homepage_cta_click',
  'not_found_home_click',
  'year_changed',
  'visit_add_attempt',
  'visit_deleted',
  'visit_reordered',
  'visit_undo',
  'calendar_reset',
  'image_export_click',
  'image_download_click',
  'statistics_export_click',
  'monthly_export_click',
  'mobile_fab_click',
  'feedback_prompt_shown',
  'feedback_prompt_dismissed',
  'feedback_dialog_open',
  'feedback_submitted',
  'acquisition_survey_shown',
  'acquisition_survey_answered',
  'acquisition_survey_dismissed',
  'animated_video_preview_open',
  'animated_video_buy_click',
  'animated_video_waitlist_join',
  'animated_video_waitlist_leave',
  'animated_video_sign_in_shown',
  'animated_video_checkout_opened',
  'animated_video_free_claimed',
  'animated_video_ready',
  'animated_video_saved',
  'animated_video_failed',
  'animated_video_checkout_back',
  'animated_video_update_requested',
  'year_end_reminder_open',
  'year_end_reminder_shown',
  'year_end_reminder_calendar_add',
  'year_end_reminder_email_submit',
  'year_end_reminder_email_turn_off',
  'account_prompt_shown',
  'account_prompt_click',
  'account_prompt_dismissed',
  'sign_in_code_sent',
  'sign_in_google_click',
  'sign_in_completed',
  'account_calendar_linked',
  'sign_out',
  'account_deleted',
  'trip_countdown_shown',
  'travel_nudge_shown',
  'travel_nudge_plan_click',
  'badges_open',
  'badge_unlocked',
  'badges_teaser_click',
  'year_compare_open',
  'map_view_change',
  'map_export_click',
  'map_teaser_click',
  'day_note_added',
  'day_note_removed',
  'day_note_teaser_click',
  'recap_open',
  'recap_complete',
  'recap_save',
  'recap_teaser_click',
] as const

export type TrackingEventType = (typeof TRACKING_EVENT_TYPES)[number]

export const DEVICE_TYPES = ['mobile', 'tablet', 'desktop'] as const

export type DeviceType = (typeof DEVICE_TYPES)[number]

export interface TrackingEvent {
  type: TrackingEventType
  timestamp: string
  deviceId: string
  deviceType?: DeviceType
  country?: string
  region?: string
  metadata?: Record<string, unknown>
}

export interface HomepageCtaClickMetadata {
  linkType:
    | 'header'
    | 'hero'
    | 'cta_section'
    | 'video_teaser'
    | 'video_teaser_details'
}

export type YearChangeSource = 'arrow' | 'grid'

export interface YearChangedMetadata {
  fromYear: number
  toYear: number
  via?: YearChangeSource
}

export type VisitSource = 'form' | 'calendar'

export interface VisitAddAttemptMetadata {
  success: boolean
  countryCode?: string
  dateCount?: number
  errorReason?: string
  source?: VisitSource
  selectionMethod?: SelectionMethod
  suggested?: boolean
  emptyOnly?: boolean
  skippedFull?: number
  skippedExisting?: number
}

export interface VisitDeletedMetadata {
  countryCode?: string
  source?: VisitSource
  dateCount?: number
}

export type ImageExportClickMetadata = TripSummary

export type ImageDownloadClickMetadata = TripSummary & {
  exportType: ExportType
}

export type MapExportSource = 'map_card' | 'export_card'

export interface MapExportClickMetadata {
  scope: 'year' | 'all'
  year: number | null
  mode: 'flags' | 'shade'
  continent: ContinentCode | null
  countryCount: number
  format: string
  source: MapExportSource
}

export interface MonthlyExportClickMetadata {
  year: number
  month: number
  source: 'sidebar' | 'header' | 'mobile_fab'
}

export interface StoredTrackingEvent extends TrackingEvent {
  _id: string
  userId?: string
}

export interface DeviceSummary {
  totalEvents: number
  firstSeen: string | null
  lastSeen: string | null
  countries: string[]
  deviceTypes: DeviceType[]
  eventCounts: Record<string, number>
}
