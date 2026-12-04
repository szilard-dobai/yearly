import type { RecapAssets, RecapPalette } from './assets'
import {
  RECAP_FPS,
  RECAP_HEIGHT,
  RECAP_WIDTH,
  SETTLED_SECONDS,
  SLIDE_SECONDS,
} from './canvas'
import { drawRecapSlide } from './scenes'
import type { RecapSlide } from './slides'

export type ClipFormat = 'video' | 'image'

export interface RecapClip {
  blob: Blob
  extension: 'mp4' | 'jpg'
}

function createCanvas() {
  const canvas = document.createElement('canvas')
  canvas.width = RECAP_WIDTH
  canvas.height = RECAP_HEIGHT
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('Canvas is not available')
  return { canvas, ctx }
}

let videoSupport: Promise<boolean> | null = null

export function canMakeVideos(): Promise<boolean> {
  if (typeof window === 'undefined' || !('VideoEncoder' in window)) {
    return Promise.resolve(false)
  }
  videoSupport ??= import('mediabunny')
    .then(({ canEncodeVideo }) =>
      canEncodeVideo('avc', {
        width: RECAP_WIDTH,
        height: RECAP_HEIGHT,
        frameRate: RECAP_FPS,
      })
    )
    .catch(() => false)
  return videoSupport
}

export async function renderRecapImage(
  slide: RecapSlide,
  assets: RecapAssets,
  palette: RecapPalette
): Promise<RecapClip> {
  const { canvas, ctx } = createCanvas()
  drawRecapSlide(ctx, slide, SETTLED_SECONDS + 1, assets, palette)
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error('Image export failed')),
      'image/jpeg',
      0.92
    )
  )
  canvas.width = 0
  canvas.height = 0
  return { blob, extension: 'jpg' }
}

export async function renderRecapVideo(
  slide: RecapSlide,
  assets: RecapAssets,
  palette: RecapPalette,
  {
    onProgress,
    signal,
  }: { onProgress?: (progress: number) => void; signal?: AbortSignal } = {}
): Promise<RecapClip> {
  const { BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH } =
    await import('mediabunny')
  const { canvas, ctx } = createCanvas()
  const target = new BufferTarget()
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target,
  })
  const source = new CanvasSource(canvas, {
    codec: 'avc',
    quality: QUALITY_HIGH,
    keyFrameInterval: 2,
  })
  output.addVideoTrack(source, { frameRate: RECAP_FPS })
  await output.start()

  const frames = Math.round(SLIDE_SECONDS * RECAP_FPS)
  try {
    for (let frame = 0; frame < frames; frame++) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
      drawRecapSlide(ctx, slide, frame / RECAP_FPS, assets, palette)
      await source.add(frame / RECAP_FPS, 1 / RECAP_FPS)
      onProgress?.((frame + 1) / frames)
    }
    await output.finalize()
  } catch (error) {
    await output.cancel().catch(() => {})
    throw error
  } finally {
    canvas.width = 0
    canvas.height = 0
  }
  if (!target.buffer) throw new Error('The video is empty')
  return {
    blob: new Blob([target.buffer], { type: 'video/mp4' }),
    extension: 'mp4',
  }
}
