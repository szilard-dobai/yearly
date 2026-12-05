import { EXPORT_BACKGROUND } from '@/lib/constants'
import {
  getEmojiImageSrc,
  getFlagImageSrc,
  getFlatFlagImageSrc,
  type EmojiName,
} from '@/lib/emoji'
import { renderMapImage } from '@/lib/world-map-image'
import { loadWorld, MAP_COLOURS } from '@/lib/world-map'
import { loadFonts, readFonts, type RecapFonts } from './canvas'
import { recapFlagCodes, type RecapSlide } from './slides'

export type RecapTheme = 'dark' | 'light'

export interface RecapPalette {
  background: string
  heading: string
  secondary: string
  muted: string
  faint: string
  accent: string
  pill: string
  pillText: string
  flagEdge: string
}

export const RECAP_PALETTES: Record<RecapTheme, RecapPalette> = {
  dark: {
    background: EXPORT_BACKGROUND.dark,
    heading: '#f4f4f5',
    secondary: '#a1a1aa',
    muted: '#71717a',
    faint: 'rgba(255,255,255,0.13)',
    accent: '#fbbf24',
    pill: '#f5f5f5',
    pillText: '#0a0a0a',
    flagEdge: 'rgba(255,255,255,0.16)',
  },
  light: {
    background: EXPORT_BACKGROUND.light,
    heading: '#101828',
    secondary: '#4a5565',
    muted: '#6a7282',
    faint: 'rgba(16,24,40,0.09)',
    accent: '#f59e0b',
    pill: '#171717',
    pillText: '#fafafa',
    flagEdge: 'rgba(16,24,40,0.12)',
  },
}

export function slideTheme(index: number, first: RecapTheme): RecapTheme {
  if (index % 2 === 0) return first
  return first === 'dark' ? 'light' : 'dark'
}

export interface RecapAssets {
  fonts: RecapFonts
  flags: ReadonlyMap<string, HTMLImageElement>
  flatFlags: ReadonlyMap<string, HTMLImageElement>
  emoji: ReadonlyMap<string, HTMLImageElement>
  map: HTMLImageElement | null
}

const MAP_IMAGE_WIDTH = 1080
export const MAP_FRAME_ASPECT = 1080 / 600

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Could not load ${src}`))
    image.src = src
  })
}

async function loadAll<K extends string>(
  entries: [K, string | null][]
): Promise<Map<K, HTMLImageElement>> {
  const loaded = await Promise.all(
    entries.map(async ([key, src]) => {
      const image = src ? await loadImage(src).catch(() => null) : null
      return [key, image] as const
    })
  )
  return new Map(
    loaded.filter((entry): entry is readonly [K, HTMLImageElement] =>
      Boolean(entry[1])
    )
  )
}

export async function loadRecapMap(
  slides: RecapSlide[],
  theme: RecapTheme
): Promise<HTMLImageElement | null> {
  const slide = slides.find((s) => s.id === 'map')
  if (!slide || slide.id !== 'map') return null
  const colours = MAP_COLOURS[theme]
  const map = await renderMapImage({
    world: await loadWorld(),
    countries: slide.countries,
    mode: 'flags',
    focusCodes: slide.countries.map((c) => c.code),
    frameAspect: MAP_FRAME_ASPECT,
    colours,
    stroke: RECAP_PALETTES[theme].background,
    width: MAP_IMAGE_WIDTH,
    pixelRatio: 1,
  })
  return loadImage(map.src)
}

export async function loadRecapImages(slides: RecapSlide[]) {
  const codes = recapFlagCodes(slides)
  const top = slides.find((slide) => slide.id === 'top-country')
  const badges = slides.find((slide) => slide.id === 'badges')
  const emoji =
    badges?.id === 'badges' ? badges.badges.map((badge) => badge.emoji) : []
  const fonts = readFonts()
  const [flags, flatFlags, emojiImages] = await Promise.all([
    loadAll(codes.map((code) => [code, getFlagImageSrc(code, 'large')])),
    loadAll(
      top?.id === 'top-country'
        ? [[top.code, getFlatFlagImageSrc(top.code)]]
        : []
    ),
    loadAll<EmojiName>(
      emoji.map((name) => [name, getEmojiImageSrc(name, 'large')])
    ),
    loadFonts(fonts),
  ])
  return { fonts, flags, flatFlags, emoji: emojiImages }
}
