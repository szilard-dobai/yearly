export const RECAP_WIDTH = 1080
export const RECAP_HEIGHT = 1920
export const RECAP_FPS = 30
export const SLIDE_SECONDS = 6
export const SETTLED_SECONDS = 3.2

export type Ctx = CanvasRenderingContext2D

export interface RecapFonts {
  sans: string
  serif: string
}

export const FALLBACK_FONTS: RecapFonts = {
  sans: 'ui-sans-serif, system-ui, sans-serif',
  serif: 'Georgia, serif',
}

export function readFonts(element: Element = document.body): RecapFonts {
  const style = getComputedStyle(element)
  const sans = style.getPropertyValue('--font-geist-sans').trim()
  const serif = style.getPropertyValue('--font-newsreader').trim()
  return {
    sans: sans ? `${sans}, ${FALLBACK_FONTS.sans}` : FALLBACK_FONTS.sans,
    serif: serif ? `${serif}, ${FALLBACK_FONTS.serif}` : FALLBACK_FONTS.serif,
  }
}

export async function loadFonts(fonts: RecapFonts) {
  if (typeof document === 'undefined' || !document.fonts) return
  const faces = [
    `400 100px ${fonts.serif}`,
    `italic 400 100px ${fonts.serif}`,
    `400 100px ${fonts.sans}`,
    `500 100px ${fonts.sans}`,
    `600 100px ${fonts.sans}`,
    `700 100px ${fonts.sans}`,
  ]
  await Promise.all(
    faces.map((face) => document.fonts.load(face).catch(() => []))
  )
}

export function sans(fonts: RecapFonts, weight: number, size: number) {
  return `${weight} ${size}px ${fonts.sans}`
}

export function serif(fonts: RecapFonts, size: number, italic = false) {
  return `${italic ? 'italic ' : ''}400 ${size}px ${fonts.serif}`
}

export function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

export function phase(t: number, start: number, duration: number) {
  return clamp01((t - start) / duration)
}

export function easeOut(p: number) {
  return 1 - (1 - p) ** 3
}

export function easeOutBack(p: number) {
  const c1 = 1.4
  const c3 = c1 + 1
  return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2
}

export function rise(
  ctx: Ctx,
  t: number,
  start: number,
  draw: () => void,
  { duration = 0.6, distance = 36 } = {}
) {
  const p = easeOut(phase(t, start, duration))
  if (p <= 0) return
  ctx.save()
  ctx.globalAlpha *= p
  ctx.translate(0, (1 - p) * distance)
  draw()
  ctx.restore()
}

export function pop(
  ctx: Ctx,
  t: number,
  start: number,
  cx: number,
  cy: number,
  draw: () => void,
  duration = 0.45
) {
  const p = phase(t, start, duration)
  if (p <= 0) return
  const scale = easeOutBack(p)
  ctx.save()
  ctx.globalAlpha *= Math.min(1, p * 2.5)
  ctx.translate(cx, cy)
  ctx.scale(scale, scale)
  ctx.translate(-cx, -cy)
  draw()
  ctx.restore()
}

export function countUp(
  t: number,
  start: number,
  duration: number,
  to: number
) {
  return Math.round(easeOut(phase(t, start, duration)) * to)
}

interface TextOptions {
  font: string
  color: string
  align?: CanvasTextAlign
}

export function text(
  ctx: Ctx,
  value: string,
  x: number,
  y: number,
  { font, color, align = 'center' }: TextOptions
) {
  ctx.font = font
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(value, x, y)
}

export function spacedText(
  ctx: Ctx,
  value: string,
  x: number,
  y: number,
  spacing: number,
  { font, color }: TextOptions
) {
  ctx.font = font
  ctx.fillStyle = color
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  const chars = [...value]
  const widths = chars.map((char) => ctx.measureText(char).width)
  const total =
    widths.reduce((sum, width) => sum + width, 0) + spacing * (chars.length - 1)
  let cursor = x - total / 2
  chars.forEach((char, i) => {
    ctx.fillText(char, cursor, y)
    cursor += widths[i] + spacing
  })
}

export function fittedSize(
  ctx: Ctx,
  value: string,
  fontAt: (size: number) => string,
  maxSize: number,
  maxWidth: number
) {
  ctx.font = fontAt(maxSize)
  const width = ctx.measureText(value).width
  return width <= maxWidth ? maxSize : Math.floor((maxSize * maxWidth) / width)
}

export function ellipsize(ctx: Ctx, value: string, maxWidth: number) {
  if (ctx.measureText(value).width <= maxWidth) return value
  let cut = value
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1)
  }
  return `${cut.trimEnd()}…`
}

export function roundedRect(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}

export function containRect(
  image: { width: number; height: number },
  maxWidth: number,
  maxHeight: number
) {
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height)
  return { width: image.width * scale, height: image.height * scale }
}

export interface GridCell {
  x: number
  y: number
}

export interface Grid {
  size: number
  cells: GridCell[]
  overflow: number
}

export function flowGrid(
  count: number,
  {
    sizes,
    width,
    height,
    rowHeight,
    gap,
  }: {
    sizes: number[]
    width: number
    height: number
    rowHeight: (size: number) => number
    gap: (size: number) => number
  }
): Grid {
  for (const [i, size] of sizes.entries()) {
    const g = gap(size)
    const columns = Math.max(1, Math.floor((width + g) / (size + g)))
    const rowStep = rowHeight(size) + g
    const maxRows = Math.max(1, Math.floor((height + g) / rowStep))
    const isLast = i === sizes.length - 1
    if (Math.ceil(count / columns) > maxRows && !isLast) continue

    const shown = Math.min(count, columns * maxRows)
    const rows = Math.ceil(shown / columns)
    const top = (height - (rows * rowStep - g)) / 2
    const cells: GridCell[] = []
    for (let index = 0; index < shown; index++) {
      const row = Math.floor(index / columns)
      const inRow = Math.min(columns, shown - row * columns)
      const rowWidth = inRow * (size + g) - g
      const column = index % columns
      cells.push({
        x: (width - rowWidth) / 2 + column * (size + g),
        y: top + row * rowStep,
      })
    }
    return { size, cells, overflow: count - shown }
  }
  return { size: sizes.at(-1) ?? 0, cells: [], overflow: count }
}
