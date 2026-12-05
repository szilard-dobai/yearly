'use client'

import { ProductName } from '@/components/ProductName'
import { Button } from '@/components/ui/button'
import {
  loadRecapImages,
  loadRecapMap,
  RECAP_PALETTES,
  slideTheme,
  type RecapAssets,
  type RecapTheme,
} from '@/lib/recap/assets'
import {
  RECAP_HEIGHT,
  RECAP_WIDTH,
  SETTLED_SECONDS,
  SLIDE_SECONDS,
} from '@/lib/recap/canvas'
import {
  canMakeVideos,
  renderRecapImage,
  renderRecapVideo,
  type ClipFormat,
} from '@/lib/recap/encode'
import { recapSignInHref } from '@/lib/recap/link'
import { drawRecapSlide } from '@/lib/recap/scenes'
import {
  describeRecapSlide,
  recapClipFilename,
  teaserContents,
  type RecapSlide,
} from '@/lib/recap/slides'
import { trackEvent } from '@/lib/tracking'
import { cn } from '@/lib/utils'
import { canShareFiles, downloadFile, shareFiles } from '@/lib/videos/save'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import {
  Download,
  Loader2,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Share2,
  SunMoon,
  X,
} from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import Link from 'next/link'
import {
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

export type RecapSource = 'export_card' | 'mobile_fab' | 'sign_in'

type SaveScope = 'one' | 'all'

type SaveState =
  | { status: 'idle' }
  | { status: 'rendering'; scope: SaveScope; progress: number; label: string }
  | { status: 'ready'; scope: SaveScope; files: File[]; format: ClipFormat }
  | { status: 'error'; scope: SaveScope }

type Images = Omit<RecapAssets, 'map'>
type Maps = Partial<Record<RecapTheme, HTMLImageElement>>

interface Transition {
  slide: RecapSlide
  theme: RecapTheme
  t: number
  start: number
  direction: 1 | -1
}

const TAP_MS = 250
const TRANSITION_SECONDS = 0.45

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function easeInOut(p: number) {
  return p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2
}

interface RecapPlayerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  year: number
  slides: RecapSlide[]
  signedIn: boolean
  source: RecapSource
}

export default function RecapPlayer({
  open,
  onOpenChange,
  ...props
}: RecapPlayerProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-70 bg-black data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            if (event.currentTarget instanceof HTMLElement) {
              event.currentTarget.focus()
            }
          }}
          className="fixed inset-0 z-70 flex flex-col items-center bg-black text-white outline-none sm:py-6"
        >
          <DialogPrimitive.Title className="sr-only">
            Your {props.year} recap
          </DialogPrimitive.Title>
          {open && props.slides.length > 0 && (
            <RecapStage {...props} onClose={() => onOpenChange(false)} />
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

interface RecapStageProps extends Omit<
  RecapPlayerProps,
  'open' | 'onOpenChange'
> {
  onClose: () => void
}

function RecapStage({
  year,
  slides,
  signedIn,
  source,
  onClose,
}: RecapStageProps) {
  const playable = signedIn ? slides : slides.slice(0, 1)
  const reducedMotion = useReducedMotion() ?? false
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [first, setFirst] = useState<RecapTheme>('dark')
  const [images, setImages] = useState<Images | null>(null)
  const [maps, setMaps] = useState<Maps>({})
  const [gate, setGate] = useState(false)
  const [format, setFormat] = useState<ClipFormat | null>(null)
  const [save, setSave] = useState<SaveState>({ status: 'idle' })

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const barsRef = useRef<(HTMLSpanElement | null)[]>([])
  const clock = useRef({ elapsed: 0, holding: false })
  const transition = useRef<Transition | null>(null)
  const press = useRef<{ time: number } | null>(null)
  const mapLoads = useRef<
    Partial<Record<RecapTheme, Promise<HTMLImageElement | null>>>
  >({})
  const clips = useRef(new Map<string, File>())
  const abort = useRef<AbortController | null>(null)
  const completed = useRef(false)
  const saving = save.status === 'rendering'
  const mapIndex = slides.findIndex((slide) => slide.id === 'map')
  const mapTheme = slideTheme(Math.max(0, mapIndex), first)
  const live = useRef({
    index,
    playable,
    slides,
    images,
    maps,
    first,
    paused: paused || saving,
    gate,
    reducedMotion,
  })

  useLayoutEffect(() => {
    live.current = {
      index,
      playable,
      slides,
      images,
      maps,
      first,
      paused: paused || saving,
      gate,
      reducedMotion,
    }
  })

  useEffect(() => {
    trackEvent('recap_open', {
      year,
      slides: slides.length,
      signedIn,
      source,
    })
  }, [year, slides.length, signedIn, source])

  useEffect(() => {
    let cancelled = false
    loadRecapImages(signedIn ? slides : slides.slice(0, 2))
      .then((loaded) => {
        if (!cancelled) setImages(loaded)
      })
      .catch((error) => console.error('Failed to load the recap:', error))
    return () => {
      cancelled = true
    }
  }, [slides, signedIn])

  const mapFor = useCallback(
    (forTheme: RecapTheme) => {
      mapLoads.current[forTheme] ??= loadRecapMap(slides, forTheme).catch(
        (error) => {
          console.error('Failed to draw the recap map:', error)
          delete mapLoads.current[forTheme]
          return null
        }
      )
      return mapLoads.current[forTheme]
    },
    [slides]
  )

  useEffect(() => {
    if (!signedIn || mapIndex < 0) return
    let cancelled = false
    mapFor(mapTheme).then((map) => {
      if (!cancelled && map)
        setMaps((current) => ({ ...current, [mapTheme]: map }))
    })
    return () => {
      cancelled = true
    }
  }, [signedIn, mapIndex, mapTheme, mapFor])

  useEffect(() => {
    if (!signedIn) return
    let cancelled = false
    canMakeVideos().then((video) => {
      if (!cancelled) setFormat(video ? 'video' : 'image')
    })
    return () => {
      cancelled = true
    }
  }, [signedIn])

  useEffect(() => () => abort.current?.abort(), [])

  useEffect(() => {
    if (!signedIn || completed.current || index !== slides.length - 1) return
    completed.current = true
    trackEvent('recap_complete', { year, slides: slides.length })
  }, [signedIn, index, slides.length, year])

  const goTo = useCallback((next: number) => {
    const state = live.current
    const fromIndex = state.gate ? 1 : state.index
    const from = state.gate ? state.slides[1] : state.playable[state.index]
    if (from && (next !== state.index || state.gate) && !state.reducedMotion) {
      transition.current = {
        slide: from,
        theme: slideTheme(fromIndex, state.first),
        t: state.gate
          ? SETTLED_SECONDS + 1
          : Math.min(clock.current.elapsed, SLIDE_SECONDS),
        start: performance.now(),
        direction: next > fromIndex ? 1 : -1,
      }
    }
    clock.current.elapsed = 0
    state.index = next
    setIndex(next)
  }, [])

  const showGate = useCallback(() => {
    const state = live.current
    const from = state.playable[state.index]
    if (from && !state.reducedMotion) {
      transition.current = {
        slide: from,
        theme: slideTheme(state.index, state.first),
        t: Math.min(clock.current.elapsed, SLIDE_SECONDS),
        start: performance.now(),
        direction: 1,
      }
    }
    clock.current.elapsed = SLIDE_SECONDS
    state.gate = true
    setGate(true)
  }, [])

  const leaveGate = useCallback(
    (to: number) => {
      goTo(to)
      live.current.gate = false
      setGate(false)
    },
    [goTo]
  )

  const next = useCallback(() => {
    const { index: current, playable: list, gate: gated } = live.current
    if (gated) return
    if (current < list.length - 1) goTo(current + 1)
    else if (!signedIn) showGate()
  }, [goTo, showGate, signedIn])

  const previous = useCallback(() => {
    leaveGate(Math.max(0, live.current.index - 1))
  }, [leaveGate])

  const replay = useCallback(() => leaveGate(0), [leaveGate])

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d', { alpha: false })
    if (!ctx) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const state = live.current
      const delta = Math.min(0.1, (now - last) / 1000)
      last = now
      const running = !state.paused && !clock.current.holding && !state.gate
      if (running && state.images) clock.current.elapsed += delta

      const elapsed = Math.min(clock.current.elapsed, SLIDE_SECONDS)
      const shownIndex = state.gate ? 1 : state.index
      const shownTheme = slideTheme(shownIndex, state.first)
      const shown = state.gate ? state.slides[1] : state.playable[state.index]
      const draw = (
        slide: RecapSlide,
        theme: RecapTheme,
        t: number,
        offset: number
      ) => {
        ctx.save()
        ctx.translate(offset, 0)
        drawRecapSlide(
          ctx,
          slide,
          t,
          { ...state.images!, map: state.maps[theme] ?? null },
          RECAP_PALETTES[theme]
        )
        ctx.restore()
      }

      if (state.images && shown) {
        const t =
          state.reducedMotion || state.gate ? SETTLED_SECONDS + 1 : elapsed
        const moving = transition.current
        const p = moving ? (now - moving.start) / 1000 / TRANSITION_SECONDS : 1
        if (moving && p < 1) {
          const shift = easeInOut(Math.max(0, p)) * RECAP_WIDTH
          draw(moving.slide, moving.theme, moving.t, -shift * moving.direction)
          draw(shown, shownTheme, t, (RECAP_WIDTH - shift) * moving.direction)
        } else {
          transition.current = null
          draw(shown, shownTheme, t, 0)
        }
      } else {
        ctx.fillStyle = RECAP_PALETTES[shownTheme].background
        ctx.fillRect(0, 0, RECAP_WIDTH, RECAP_HEIGHT)
      }

      barsRef.current.forEach((bar, i) => {
        if (!bar) return
        const fill =
          i < state.index ? 1 : i === state.index ? elapsed / SLIDE_SECONDS : 0
        bar.style.transform = `scaleX(${state.gate && i === 0 ? 1 : fill})`
      })

      if (running && state.images && clock.current.elapsed >= SLIDE_SECONDS) {
        if (state.index < state.playable.length - 1) goTo(state.index + 1)
        else if (!signedIn) showGate()
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [goTo, showGate, signedIn])

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    press.current = { time: performance.now() }
    clock.current.holding = true
  }

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const pressed = press.current
    press.current = null
    clock.current.holding = false
    if (!pressed || performance.now() - pressed.time > TAP_MS) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (event.clientX - rect.left < rect.width / 3) previous()
    else next()
  }

  const onPointerCancel = () => {
    press.current = null
    clock.current.holding = false
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') next()
      else if (event.key === 'ArrowLeft') previous()
      else if (
        event.key === ' ' &&
        !(event.target instanceof HTMLButtonElement) &&
        !(event.target instanceof HTMLAnchorElement)
      ) {
        event.preventDefault()
        setPaused((value) => !value)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [next, previous])

  const makeFiles = async (scope: SaveScope) => {
    if (!images) throw new Error('The recap is still loading')
    const targets =
      scope === 'all'
        ? slides.map((slide, i) => ({ slide, i }))
        : [{ slide: slides[index], i: index }]
    const video = await canMakeVideos()
    const controller = new AbortController()
    abort.current = controller
    const files: File[] = []
    let shownPercent = -1
    for (const [k, { slide, i }] of targets.entries()) {
      const label =
        targets.length === 1
          ? 'Making your clip…'
          : `Making clip ${k + 1} of ${targets.length}…`
      const report = (part: number) => {
        const percent = Math.round(((k + part) / targets.length) * 100)
        if (percent === shownPercent) return
        shownPercent = percent
        setSave({ status: 'rendering', scope, progress: percent, label })
      }
      report(0)
      const theme = slideTheme(i, first)
      const key = `${theme}:${video ? 'video' : 'image'}:${i}`
      let file = clips.current.get(key)
      if (!file) {
        const palette = RECAP_PALETTES[theme]
        const map = slide.id === 'map' ? await mapFor(theme) : null
        const assets: RecapAssets = { ...images, map }
        const clip = video
          ? await renderRecapVideo(slide, assets, palette, {
              signal: controller.signal,
              onProgress: report,
            })
          : await renderRecapImage(slide, assets, palette)
        file = new File(
          [clip.blob],
          `${recapClipFilename(slide, i)}.${clip.extension}`,
          { type: clip.blob.type }
        )
        clips.current.set(key, file)
      }
      files.push(file)
      report(1)
    }
    return { files, format: (video ? 'video' : 'image') as ClipFormat }
  }

  const deliver = async (
    files: File[],
    scope: SaveScope,
    clipFormat: ClipFormat
  ) => {
    const track = (method: 'share' | 'download') =>
      trackEvent('recap_save', {
        year,
        clips: files.length,
        scope,
        format: clipFormat,
        method,
        firstTheme: first,
      })
    if (canShareFiles(files)) {
      const outcome = await shareFiles(files)
      if (outcome === 'shared') {
        track('share')
        setSave({ status: 'idle' })
        return
      }
      if (outcome === 'blocked') {
        setSave({ status: 'ready', scope, files, format: clipFormat })
        return
      }
      if (outcome === 'cancelled') {
        setSave({ status: 'idle' })
        return
      }
    }
    for (const [i, file] of files.entries()) {
      if (i > 0) await sleep(400)
      downloadFile(file)
    }
    track('download')
    setSave({ status: 'idle' })
  }

  const handleSave = async (scope: SaveScope) => {
    try {
      const { files, format: clipFormat } = await makeFiles(scope)
      await deliver(files, scope, clipFormat)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      console.error('Failed to save the recap:', error)
      setSave({ status: 'error', scope })
    }
  }

  const handleShareReady = async () => {
    if (save.status !== 'ready') return
    await deliver(save.files, save.scope, save.format)
  }

  const current = gate ? null : playable[index]
  const dark = gate || slideTheme(index, first) === 'dark'
  const ink = dark ? 'text-white' : 'text-black'
  const clipWord = format === 'image' ? 'image' : 'clip'

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center">
      <div className="relative flex min-h-0 w-full flex-1 items-center justify-center [container-type:size]">
        <div
          className="relative overflow-hidden sm:rounded-2xl"
          style={{
            width: 'min(100cqw, 100cqh * 9 / 16)',
            aspectRatio: '9 / 16',
          }}
        >
          <canvas
            ref={canvasRef}
            width={RECAP_WIDTH}
            height={RECAP_HEIGHT}
            aria-hidden="true"
            className="block size-full"
          />
          <p className="sr-only" aria-live="polite">
            {current ? describeRecapSlide(current) : ''}
          </p>

          <div
            className="absolute inset-0 touch-none select-none"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onPointerLeave={onPointerCancel}
            onContextMenu={(event) => event.preventDefault()}
          />

          {!gate && (
            <>
              <button type="button" className="sr-only" onClick={previous}>
                Previous slide
              </button>
              <button type="button" className="sr-only" onClick={next}>
                Next slide
              </button>
            </>
          )}

          {!images && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <Loader2 className={cn('size-8 animate-spin opacity-60', ink)} />
            </div>
          )}

          {gate && (
            <RecapGate
              year={year}
              slides={slides}
              onReplay={replay}
              onClose={onClose}
            />
          )}

          <div className="pointer-events-none absolute inset-x-3 top-3 flex gap-1">
            {slides.map((slide, i) => (
              <span
                key={slide.id}
                className={cn(
                  'h-[3px] flex-1 overflow-hidden rounded-full transition-colors duration-300',
                  dark ? 'bg-white/25' : 'bg-black/15'
                )}
              >
                <span
                  ref={(element) => {
                    barsRef.current[i] = element
                  }}
                  className={cn(
                    'block h-full origin-left rounded-full transition-colors duration-300',
                    dark ? 'bg-white' : 'bg-black'
                  )}
                  style={{ transform: 'scaleX(0)' }}
                />
              </span>
            ))}
          </div>

          <div
            className={cn(
              'absolute top-6 right-2 flex gap-0.5 transition-colors duration-300',
              ink
            )}
          >
            {!gate && (
              <button
                type="button"
                onClick={() =>
                  setFirst((value) => (value === 'dark' ? 'light' : 'dark'))
                }
                aria-label="Swap light and dark slides"
                className={cn(
                  'flex size-10 cursor-pointer items-center justify-center rounded-full',
                  dark ? 'hover:bg-white/10' : 'hover:bg-black/5'
                )}
              >
                <SunMoon className="size-5" />
              </button>
            )}
            {!gate && (
              <button
                type="button"
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? 'Play' : 'Pause'}
                className={cn(
                  'flex size-10 cursor-pointer items-center justify-center rounded-full',
                  dark ? 'hover:bg-white/10' : 'hover:bg-black/5'
                )}
              >
                {paused ? (
                  <Play className="size-5" />
                ) : (
                  <Pause className="size-5" />
                )}
              </button>
            )}
            <DialogPrimitive.Close
              aria-label="Close"
              className={cn(
                'flex size-10 cursor-pointer items-center justify-center rounded-full',
                dark ? 'hover:bg-white/10' : 'hover:bg-black/5'
              )}
            >
              <X className="size-5" />
            </DialogPrimitive.Close>
          </div>
        </div>
      </div>

      {signedIn && (
        <RecapSaveBar
          count={slides.length}
          clipWord={clipWord}
          save={save}
          ready={images !== null && format !== null}
          onSaveOne={() => handleSave('one')}
          onSaveAll={() => handleSave('all')}
          onShareReady={handleShareReady}
        />
      )}
    </div>
  )
}

function RecapGate({
  year,
  slides,
  onReplay,
  onClose,
}: {
  year: number
  slides: RecapSlide[]
  onReplay: () => void
  onClose: () => void
}) {
  const more = slides.length - 1
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-black/60 px-8 text-center text-white backdrop-blur-xl">
      <span className="flex size-14 items-center justify-center rounded-full bg-white/12">
        <Lock className="size-6" />
      </span>
      <div className="space-y-3">
        <h3 className="font-serif text-3xl leading-tight">
          See the rest of your {year}
        </h3>
        <p className="text-sm leading-relaxed text-white/75">
          {more} more slides: your {teaserContents(slides)}. Save each one as a
          clip for your story.
        </p>
      </div>
      <div className="w-full max-w-64 space-y-3">
        <Button
          asChild
          size="lg"
          className="w-full bg-white text-black hover:bg-white/90"
        >
          <Link
            href={recapSignInHref(year)}
            onClick={() => {
              trackEvent('recap_teaser_click', { year, slides: slides.length })
              onClose()
            }}
          >
            Sign in to watch it all
          </Link>
        </Button>
        <button
          type="button"
          onClick={onReplay}
          className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-white/80 hover:text-white"
        >
          <RotateCcw className="size-3.5" />
          Replay
        </button>
      </div>
      <p className="text-xs leading-relaxed text-white/60">
        A free account saves your calendar. You can keep using <ProductName />{' '}
        without one.
      </p>
    </div>
  )
}

function RecapSaveBar({
  count,
  clipWord,
  save,
  ready,
  onSaveOne,
  onSaveAll,
  onShareReady,
}: {
  count: number
  clipWord: string
  save: SaveState
  ready: boolean
  onSaveOne: () => void
  onSaveAll: () => void
  onShareReady: () => void
}) {
  const note =
    save.status === 'error'
      ? `We couldn't make your ${clipWord}s. Try again.`
      : save.status === 'ready'
        ? `Your ${clipWord}s are ready. Tap Share to save them.`
        : clipWord === 'image'
          ? "This browser can't make videos, so each slide saves as an image."
          : null

  return (
    <div className="w-full max-w-md shrink-0 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {save.status === 'ready' ? (
        <Button
          size="lg"
          className="w-full bg-white text-black hover:bg-white/90"
          onClick={onShareReady}
        >
          <Share2 />
          Share{' '}
          {save.files.length === 1
            ? clipWord
            : `${save.files.length} ${clipWord}s`}
        </Button>
      ) : save.status === 'rendering' ? (
        <div
          role="progressbar"
          aria-valuenow={save.progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={save.label}
          className="relative flex h-10 w-full items-center justify-center overflow-hidden rounded-md bg-white/10 text-sm font-medium"
        >
          <span
            className="absolute inset-y-0 left-0 bg-white/20 transition-[width] duration-150"
            style={{ width: `${save.progress}%` }}
          />
          <span className="relative flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" />
            {save.label}
          </span>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button
            size="lg"
            variant="outline"
            disabled={!ready}
            onClick={onSaveOne}
            className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white dark:border-white/20 dark:bg-transparent dark:hover:bg-white/10"
          >
            <Download />
            This {clipWord}
          </Button>
          <Button
            size="lg"
            disabled={!ready}
            onClick={onSaveAll}
            className="flex-1 bg-white text-black hover:bg-white/90 dark:bg-white dark:text-black dark:hover:bg-white/90"
          >
            <Download />
            Save all {count} {clipWord}s
          </Button>
        </div>
      )}
      {note && (
        <p
          role={save.status === 'error' ? 'alert' : 'status'}
          className="mt-2 text-center text-xs text-white/60"
        >
          {note}
        </p>
      )}
    </div>
  )
}
