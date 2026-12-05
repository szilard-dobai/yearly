import { MONTH_NAMES } from '@/lib/constants'
import { countryName, formatDayRange, tripName } from '@/lib/trips'
import { shareOfWorld } from '@/lib/world-map'
import type { RecapAssets, RecapPalette } from './assets'
import {
  containRect,
  countUp,
  type Ctx,
  ellipsize,
  fittedSize,
  flowGrid,
  phase,
  easeOut,
  pop,
  RECAP_HEIGHT,
  RECAP_WIDTH,
  rise,
  roundedRect,
  sans,
  serif,
  spacedText,
  text,
} from './canvas'
import { percentOfYear, plural, type RecapSlide } from './slides'

const W = RECAP_WIDTH
const CENTER = W / 2
const CONTENT_WIDTH = 940
const KICKER_Y = 300
const WATERMARK_Y = 1748
const FLAG_RATIO = 0.75

interface Scene {
  ctx: Ctx
  t: number
  assets: RecapAssets
  palette: RecapPalette
}

function drawLogo(ctx: Ctx, x: number, y: number, size: number, color: string) {
  const unit = size / 40
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(unit, unit)
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = 2.5
  roundedRect(ctx, 4, 6, 32, 28, 3)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(4, 14)
  ctx.lineTo(36, 14)
  ctx.stroke()
  for (const cx of [12, 20, 28]) {
    for (const cy of [19, 24, 29]) {
      ctx.beginPath()
      ctx.arc(cx, cy, 1.75, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

function drawWatermark({ ctx, assets, palette }: Scene) {
  const { fonts } = assets
  const small = sans(fonts, 400, 27)
  const strong = sans(fonts, 600, 42)
  const logo = 46
  ctx.font = small
  const madeWith = ctx.measureText('made with').width
  ctx.font = strong
  const domain = ctx.measureText('yearly.world').width
  const total = madeWith + 12 + logo + 8 + domain
  let x = CENTER - total / 2
  text(ctx, 'made with', x, WATERMARK_Y, {
    font: small,
    color: palette.secondary,
    align: 'left',
  })
  x += madeWith + 12
  drawLogo(ctx, x, WATERMARK_Y - logo * 0.82, logo, palette.heading)
  x += logo + 8
  text(ctx, 'yearly.world', x, WATERMARK_Y, {
    font: strong,
    color: palette.heading,
    align: 'left',
  })
}

function drawKicker({ ctx, assets, palette }: Scene, year: number) {
  spacedText(ctx, `MY ${year} IN TRAVEL`, CENTER, KICKER_Y, 7, {
    font: sans(assets.fonts, 600, 32),
    color: palette.secondary,
  })
}

function drawNumberBlock(
  scene: Scene,
  value: number,
  label: string,
  sub?: string
) {
  const { ctx, t, assets, palette } = scene
  const { fonts } = assets
  const shown = String(countUp(t, 0.15, 1.1, value))
  const size = fittedSize(
    ctx,
    String(value),
    (s) => sans(fonts, 700, s),
    300,
    CONTENT_WIDTH
  )
  rise(ctx, t, 0.1, () =>
    text(ctx, shown, CENTER, 700, {
      font: sans(fonts, 700, size),
      color: palette.heading,
    })
  )
  const labelSize = fittedSize(
    ctx,
    label,
    (s) => serif(fonts, s, true),
    104,
    CONTENT_WIDTH
  )
  rise(ctx, t, 0.35, () =>
    text(ctx, label, CENTER, 830, {
      font: serif(fonts, labelSize, true),
      color: palette.heading,
    })
  )
  if (sub) {
    rise(ctx, t, 0.55, () =>
      text(ctx, sub, CENTER, 910, {
        font: sans(fonts, 400, 40),
        color: palette.secondary,
      })
    )
  }
}

function drawHeadlineBlock(
  scene: Scene,
  label: string,
  headline: string,
  sub?: string
) {
  const { ctx, t, assets, palette } = scene
  const { fonts } = assets
  rise(ctx, t, 0.1, () =>
    text(ctx, label, CENTER, 560, {
      font: sans(fonts, 500, 44),
      color: palette.secondary,
    })
  )
  const size = fittedSize(
    ctx,
    headline,
    (s) => serif(fonts, s),
    190,
    CONTENT_WIDTH
  )
  rise(
    ctx,
    t,
    0.25,
    () =>
      text(ctx, headline, CENTER, 750, {
        font: serif(fonts, size),
        color: palette.heading,
      }),
    { distance: 50, duration: 0.7 }
  )
  if (sub) {
    rise(ctx, t, 0.5, () => {
      ctx.font = sans(fonts, 400, 42)
      text(ctx, ellipsize(ctx, sub, CONTENT_WIDTH), CENTER, 880, {
        font: sans(fonts, 400, 42),
        color: palette.secondary,
      })
    })
  }
}

function drawFlag(
  { ctx, assets }: Scene,
  code: string,
  x: number,
  y: number,
  width: number
) {
  const image = assets.flags.get(code)
  if (!image) return
  const height = (width * image.naturalHeight) / image.naturalWidth
  ctx.drawImage(image, x, y, width, height)
}

function drawOverflowChip(
  { ctx, assets, palette }: Scene,
  count: number,
  x: number,
  y: number,
  width: number,
  height: number
) {
  ctx.fillStyle = palette.faint
  roundedRect(ctx, x, y, width, height, height * 0.22)
  ctx.fill()
  const size = Math.round(height * 0.42)
  text(ctx, `+${count}`, x + width / 2, y + height / 2 + size * 0.36, {
    font: sans(assets.fonts, 600, size),
    color: palette.secondary,
  })
}

function drawFlagGrid(
  scene: Scene,
  codes: string[],
  area: { top: number; height: number },
  { start, names }: { start: number; names: boolean }
) {
  const { ctx, t, assets, palette } = scene
  const labelled = names && codes.length <= 12
  const nameHeight = 50
  const grid = flowGrid(codes.length, {
    sizes: labelled
      ? [160, 140, 124, 112]
      : [170, 150, 132, 116, 102, 90, 80, 70, 62, 54],
    width: CONTENT_WIDTH - 40,
    height: area.height,
    rowHeight: (size) => size * FLAG_RATIO + (labelled ? nameHeight : 0),
    gap: (size) => size * (labelled ? 0.34 : 0.24),
  })
  const left = (W - (CONTENT_WIDTH - 40)) / 2
  const stagger = Math.min(0.09, 1.5 / Math.max(1, grid.cells.length))
  grid.cells.forEach((cell, i) => {
    const x = left + cell.x
    const y = area.top + cell.y
    const width = grid.size
    const height = width * FLAG_RATIO
    const isChip = grid.overflow > 0 && i === grid.cells.length - 1
    pop(ctx, t, start + i * stagger, x + width / 2, y + height / 2, () => {
      if (isChip) {
        drawOverflowChip(scene, grid.overflow + 1, x, y, width, height)
        return
      }
      drawFlag(scene, codes[i], x, y, width)
      if (labelled) {
        const font = sans(assets.fonts, 500, 30)
        ctx.font = font
        const gap = width * 0.34
        text(
          ctx,
          ellipsize(ctx, countryName(codes[i]), width + gap * 0.8),
          x + width / 2,
          y + height + 40,
          { font, color: palette.secondary }
        )
      }
    })
  })
}

function drawIntro(scene: Scene, slide: Extract<RecapSlide, { id: 'intro' }>) {
  const { ctx, t, assets, palette } = scene
  rise(ctx, t, 0.1, () =>
    spacedText(ctx, 'MY YEAR IN TRAVEL', CENTER, 620, 9, {
      font: sans(assets.fonts, 600, 38),
      color: palette.secondary,
    })
  )
  rise(
    ctx,
    t,
    0.25,
    () =>
      text(ctx, String(slide.year), CENTER, 930, {
        font: serif(assets.fonts, 360),
        color: palette.heading,
      }),
    { distance: 70, duration: 0.9 }
  )
  drawFlagGrid(
    scene,
    slide.countries,
    { top: 1040, height: 470 },
    { start: 0.9, names: false }
  )
}

function drawCountries(
  scene: Scene,
  slide: Extract<RecapSlide, { id: 'countries' }>
) {
  const count = slide.countries.length
  drawNumberBlock(scene, count, plural(count, 'country', 'countries'))
  drawFlagGrid(
    scene,
    slide.countries,
    { top: 930, height: 650 },
    { start: 0.6, names: true }
  )
}

function drawDays(scene: Scene, slide: Extract<RecapSlide, { id: 'days' }>) {
  const { ctx, t, palette } = scene
  drawNumberBlock(
    scene,
    slide.days,
    plural(slide.days, 'day abroad', 'days abroad'),
    percentOfYear(slide.days, slide.yearLength)
  )
  const columns = 26
  const cell = 860 / columns
  const radius = cell * 0.34
  const left = (W - columns * cell) / 2 + cell / 2
  const top = 1030
  const away = new Set(slide.awayDays)
  const base = easeOut(phase(t, 0.5, 0.5))
  for (let day = 0; day < slide.yearLength; day++) {
    const cx = left + (day % columns) * cell
    const cy = top + Math.floor(day / columns) * cell
    const lit = away.has(day)
    const p = lit ? phase(t, 0.8 + (day / slide.yearLength) * 1.5, 0.3) : 0
    if (base > 0 && p < 1) {
      ctx.globalAlpha = base
      ctx.fillStyle = palette.faint
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }
    if (p > 0) {
      const scale = 0.4 + 0.6 * easeOut(p)
      ctx.fillStyle = palette.accent
      ctx.beginPath()
      ctx.arc(cx, cy, radius * scale, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function drawTopCountry(
  scene: Scene,
  slide: Extract<RecapSlide, { id: 'top-country' }>
) {
  const { ctx, t, assets, palette } = scene
  const { fonts } = assets
  rise(ctx, t, 0.1, () =>
    text(ctx, 'Most days in', CENTER, 600, {
      font: sans(fonts, 500, 44),
      color: palette.secondary,
    })
  )

  const flat = assets.flatFlags.get(slide.code)
  const waved = assets.flags.get(slide.code)
  const centerY = 870
  pop(
    ctx,
    t,
    0.3,
    CENTER,
    centerY,
    () => {
      if (flat) {
        const box = containRect(
          { width: flat.naturalWidth, height: flat.naturalHeight },
          600,
          380
        )
        const x = CENTER - box.width / 2
        const y = centerY - box.height / 2
        ctx.save()
        roundedRect(ctx, x, y, box.width, box.height, 26)
        ctx.clip()
        ctx.drawImage(flat, x, y, box.width, box.height)
        ctx.restore()
        ctx.strokeStyle = palette.flagEdge
        ctx.lineWidth = 3
        roundedRect(ctx, x, y, box.width, box.height, 26)
        ctx.stroke()
      } else if (waved) {
        drawFlag(scene, slide.code, CENTER - 200, centerY - 150, 400)
      }
    },
    0.6
  )

  const name = countryName(slide.code)
  const size = fittedSize(ctx, name, (s) => serif(fonts, s), 150, CONTENT_WIDTH)
  rise(ctx, t, 0.6, () =>
    text(ctx, name, CENTER, 1230, {
      font: serif(fonts, size),
      color: palette.heading,
    })
  )
  const sub = `${slide.days} ${plural(slide.days, 'day', 'days')} over ${slide.trips} ${plural(slide.trips, 'trip', 'trips')}`
  rise(ctx, t, 0.8, () =>
    text(ctx, sub, CENTER, 1320, {
      font: sans(fonts, 400, 44),
      color: palette.secondary,
    })
  )
}

function drawBusiestMonth(
  scene: Scene,
  slide: Extract<RecapSlide, { id: 'busiest-month' }>
) {
  const { ctx, t, assets, palette } = scene
  drawHeadlineBlock(
    scene,
    'Busiest month',
    MONTH_NAMES[slide.month],
    `${slide.days} ${plural(slide.days, 'day', 'days')} away`
  )
  const barWidth = 56
  const gap = 18
  const left = (W - (12 * barWidth + 11 * gap)) / 2
  const baseY = 1450
  const maxHeight = 440
  const max = Math.max(1, ...slide.months)
  slide.months.forEach((days, i) => {
    const x = left + i * (barWidth + gap)
    const grow = easeOut(phase(t, 0.6 + i * 0.05, 0.6))
    const busiest = i === slide.month
    if (days > 0 && grow > 0) {
      const height = Math.max(12, (days / max) * maxHeight) * grow
      ctx.save()
      ctx.fillStyle = busiest ? palette.accent : palette.heading
      ctx.globalAlpha = busiest ? 1 : 0.22
      roundedRect(ctx, x, baseY - height, barWidth, height, 10)
      ctx.fill()
      ctx.restore()
    } else if (grow > 0) {
      ctx.fillStyle = palette.faint
      roundedRect(ctx, x, baseY - 8, barWidth, 8, 4)
      ctx.fill()
    }
    rise(
      ctx,
      t,
      0.5,
      () =>
        text(ctx, MONTH_NAMES[i][0], x + barWidth / 2, baseY + 56, {
          font: sans(assets.fonts, busiest ? 700 : 500, 30),
          color: busiest ? palette.heading : palette.muted,
        }),
      { distance: 12 }
    )
  })
}

function drawLongestTrip(
  scene: Scene,
  slide: Extract<RecapSlide, { id: 'longest-trip' }>
) {
  const { ctx, t, assets, palette } = scene
  const { fonts } = assets
  rise(ctx, t, 0.1, () =>
    text(ctx, 'Longest trip', CENTER, 560, {
      font: sans(fonts, 500, 44),
      color: palette.secondary,
    })
  )
  const headline = `${slide.days} ${plural(slide.days, 'day', 'days')}`
  rise(
    ctx,
    t,
    0.25,
    () =>
      text(ctx, headline, CENTER, 750, {
        font: serif(fonts, 190),
        color: palette.heading,
      }),
    { distance: 50, duration: 0.7 }
  )
  const name = tripName({
    start: slide.start,
    end: slide.end,
    days: [],
    countries: slide.countries,
  })
  rise(ctx, t, 0.5, () => {
    const font = sans(fonts, 500, 48)
    ctx.font = font
    text(ctx, ellipsize(ctx, name, CONTENT_WIDTH), CENTER, 880, {
      font,
      color: palette.heading,
    })
  })
  rise(ctx, t, 0.65, () =>
    text(ctx, formatDayRange(slide.start, slide.end), CENTER, 950, {
      font: sans(fonts, 400, 40),
      color: palette.secondary,
    })
  )
  drawFlagGrid(
    scene,
    slide.countries,
    { top: 1030, height: 440 },
    { start: 0.85, names: false }
  )
}

function drawNewCountries(
  scene: Scene,
  slide: Extract<RecapSlide, { id: 'new-countries' }>
) {
  const count = slide.countries.length
  drawHeadlineBlock(
    scene,
    'First time in',
    `${count} ${plural(count, 'country', 'countries')}`
  )
  drawFlagGrid(
    scene,
    slide.countries,
    { top: 880, height: 680 },
    { start: 0.6, names: true }
  )
}

function drawMap(scene: Scene, slide: Extract<RecapSlide, { id: 'map' }>) {
  const { ctx, t, assets } = scene
  const count = slide.countries.length
  const share = shareOfWorld(count)
  const countries = `${count} ${plural(count, 'country', 'countries')}`
  drawHeadlineBlock(
    scene,
    'On the map',
    `${slide.continents} ${plural(slide.continents, 'continent', 'continents')}`,
    share >= 1 ? `${countries}, ${share}% of the world` : countries
  )
  const map = assets.map
  if (!map) return
  const box = containRect(
    { width: map.naturalWidth, height: map.naturalHeight },
    RECAP_WIDTH,
    600
  )
  const p = easeOut(phase(t, 0.55, 0.9))
  if (p <= 0) return
  const scale = 0.94 + 0.06 * p
  const centerY = 960 + 600 / 2
  ctx.save()
  ctx.globalAlpha *= p
  ctx.translate(CENTER, centerY)
  ctx.scale(scale, scale)
  ctx.drawImage(map, -box.width / 2, -box.height / 2, box.width, box.height)
  ctx.restore()
}

function drawMedal(
  { ctx, assets }: Scene,
  emoji: string,
  cx: number,
  cy: number,
  radius: number
) {
  const gradient = ctx.createLinearGradient(
    cx - radius,
    cy - radius,
    cx + radius,
    cy + radius
  )
  gradient.addColorStop(0, '#fde68a')
  gradient.addColorStop(0.5, '#fcd34d')
  gradient.addColorStop(1, '#fb923c')
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'
  ctx.lineWidth = radius * 0.04
  ctx.beginPath()
  ctx.arc(cx, cy, radius * 0.9, 0, Math.PI * 2)
  ctx.stroke()
  const image = assets.emoji.get(emoji)
  if (image) {
    const size = radius * 1.05
    ctx.drawImage(image, cx - size / 2, cy - size / 2, size, size)
  }
}

function drawBadges(
  scene: Scene,
  slide: Extract<RecapSlide, { id: 'badges' }>
) {
  const { ctx, t, assets, palette } = scene
  const count = slide.badges.length
  drawNumberBlock(scene, count, plural(count, 'new badge', 'new badges'))
  const labelled = count <= 9
  const nameHeight = 64
  const grid = flowGrid(count, {
    sizes: labelled ? [200, 170, 150] : [130, 110, 96, 84],
    width: CONTENT_WIDTH - 60,
    height: 640,
    rowHeight: (size) => size + (labelled ? nameHeight : 0),
    gap: (size) => size * 0.36,
  })
  const left = (W - (CONTENT_WIDTH - 60)) / 2
  const top = 930
  const stagger = Math.min(0.12, 1.4 / Math.max(1, grid.cells.length))
  grid.cells.forEach((cell, i) => {
    const size = grid.size
    const cx = left + cell.x + size / 2
    const cy = top + cell.y + size / 2
    const isChip = grid.overflow > 0 && i === grid.cells.length - 1
    pop(ctx, t, 0.6 + i * stagger, cx, cy, () => {
      if (isChip) {
        drawOverflowChip(
          scene,
          grid.overflow + 1,
          cx - size / 2,
          cy - size / 2,
          size,
          size
        )
        return
      }
      const badge = slide.badges[i]
      drawMedal(scene, badge.emoji, cx, cy, size / 2)
      if (labelled) {
        const font = sans(assets.fonts, 500, 30)
        ctx.font = font
        text(
          ctx,
          ellipsize(ctx, badge.name, size * 1.34),
          cx,
          cy + size / 2 + 50,
          { font, color: palette.heading }
        )
      }
    })
  })
}

function drawOutro(scene: Scene, slide: Extract<RecapSlide, { id: 'outro' }>) {
  const { ctx, t, assets, palette } = scene
  const { fonts } = assets
  rise(ctx, t, 0.1, () =>
    text(ctx, "That's my", CENTER, 620, {
      font: serif(fonts, 120, true),
      color: palette.heading,
    })
  )
  rise(
    ctx,
    t,
    0.3,
    () =>
      text(ctx, `${slide.year}.`, CENTER, 920, {
        font: serif(fonts, 320),
        color: palette.heading,
      }),
    { distance: 60, duration: 0.8 }
  )
  const stats = [
    [slide.countries, plural(slide.countries, 'country', 'countries')],
    [slide.days, plural(slide.days, 'day abroad', 'days abroad')],
    [slide.trips, plural(slide.trips, 'trip', 'trips')],
  ] as const
  stats.forEach(([value, label], i) => {
    const x = CENTER + (i - 1) * 320
    rise(ctx, t, 0.6 + i * 0.1, () => {
      text(ctx, String(value), x, 1150, {
        font: sans(fonts, 700, 120),
        color: palette.heading,
      })
      text(ctx, label, x, 1215, {
        font: sans(fonts, 500, 36),
        color: palette.secondary,
      })
    })
  })

  rise(ctx, t, 1.1, () => {
    const font = sans(fonts, 600, 48)
    ctx.font = font
    const width = ctx.measureText('yearly.world').width + 120
    const height = 112
    ctx.fillStyle = palette.pill
    roundedRect(ctx, CENTER - width / 2, 1380, width, height, height / 2)
    ctx.fill()
    text(ctx, 'yearly.world', CENTER, 1380 + height / 2 + 17, {
      font,
      color: palette.pillText,
    })
  })
  rise(ctx, t, 1.25, () =>
    text(ctx, 'Make your own travel calendar', CENTER, 1570, {
      font: sans(fonts, 400, 36),
      color: palette.muted,
    })
  )
}

export function drawRecapSlide(
  ctx: Ctx,
  slide: RecapSlide,
  t: number,
  assets: RecapAssets,
  palette: RecapPalette
) {
  const scene: Scene = { ctx, t, assets, palette }
  ctx.save()
  ctx.globalAlpha = 1
  ctx.fillStyle = palette.background
  ctx.fillRect(0, 0, RECAP_WIDTH, RECAP_HEIGHT)
  ctx.imageSmoothingQuality = 'high'

  if (slide.id !== 'intro' && slide.id !== 'outro') {
    drawKicker(scene, slide.year)
  }
  switch (slide.id) {
    case 'intro':
      drawIntro(scene, slide)
      break
    case 'countries':
      drawCountries(scene, slide)
      break
    case 'days':
      drawDays(scene, slide)
      break
    case 'top-country':
      drawTopCountry(scene, slide)
      break
    case 'busiest-month':
      drawBusiestMonth(scene, slide)
      break
    case 'longest-trip':
      drawLongestTrip(scene, slide)
      break
    case 'new-countries':
      drawNewCountries(scene, slide)
      break
    case 'map':
      drawMap(scene, slide)
      break
    case 'badges':
      drawBadges(scene, slide)
      break
    case 'outro':
      drawOutro(scene, slide)
      break
  }
  if (slide.id !== 'outro') drawWatermark(scene)
  ctx.restore()
}
