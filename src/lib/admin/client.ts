import type { GiftedCredit } from '@/lib/videos/credits'

export interface DeviceDeletionResult {
  deletedEvents: number
  deletedFeedback: number
}

async function adminRequest<T>(
  url: string,
  method: 'DELETE' | 'GET' | 'POST',
  onUnauthorized: () => void,
  failure: string,
  body?: unknown
): Promise<T> {
  const response = await fetch(
    url,
    body === undefined
      ? { method }
      : {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
  )
  if (response.status === 401) {
    onUnauthorized()
    throw new Error('Your admin session has expired')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error ?? failure)
  }
  return data as T
}

function adminDelete<T>(url: string, onUnauthorized: () => void): Promise<T> {
  return adminRequest<T>(url, 'DELETE', onUnauthorized, 'Failed to delete')
}

export function deleteTrackingEvent(id: string, onUnauthorized: () => void) {
  return adminDelete(`/api/tracking/${encodeURIComponent(id)}`, onUnauthorized)
}

export function deleteFeedbackEntry(id: string, onUnauthorized: () => void) {
  return adminDelete(`/api/feedback/${encodeURIComponent(id)}`, onUnauthorized)
}

export function deleteDeviceActivity(
  deviceId: string,
  onUnauthorized: () => void
) {
  return adminDelete<DeviceDeletionResult>(
    `/api/admin/devices/${encodeURIComponent(deviceId)}`,
    onUnauthorized
  )
}

export function renderVideoOrderAgain(
  orderId: string,
  onUnauthorized: () => void
) {
  return adminRequest(
    `/api/admin/video-orders/${encodeURIComponent(orderId)}/render-again`,
    'POST',
    onUnauthorized,
    'Failed to start the render'
  )
}

export function listFreeVideos(onUnauthorized: () => void) {
  return adminRequest<{ credits: GiftedCredit[] }>(
    '/api/admin/video-credits',
    'GET',
    onUnauthorized,
    'Failed to load free videos'
  )
}

export function giveFreeVideo(
  input: { email: string; lastDay: string },
  onUnauthorized: () => void
) {
  return adminRequest<{ credit: GiftedCredit }>(
    '/api/admin/video-credits',
    'POST',
    onUnauthorized,
    'Failed to give the free video',
    input
  )
}

export function removeFreeVideo(email: string, onUnauthorized: () => void) {
  return adminRequest<{ removed: true }>(
    '/api/admin/video-credits',
    'DELETE',
    onUnauthorized,
    'Failed to remove the free video',
    { email }
  )
}
