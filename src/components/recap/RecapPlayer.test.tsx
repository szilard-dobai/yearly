import { trackEvent } from '@/lib/tracking'
import { toDayMap } from '@/lib/trips'
import { buildRecapSlides } from '@/lib/recap/slides'
import { render, screen, waitFor } from '@/test/test-utils'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import RecapButton from './RecapButton'
import RecapPlayer from './RecapPlayer'

vi.mock('@/lib/tracking', () => ({
  trackEvent: vi.fn(),
  getDeviceType: () => 'desktop',
}))

vi.mock('@/lib/recap/assets', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/recap/assets')>()),
  loadRecapImages: vi.fn(async () => ({
    fonts: { sans: 'sans-serif', serif: 'serif' },
    flags: new Map(),
    flatFlags: new Map(),
    emoji: new Map(),
  })),
  loadRecapMap: vi.fn(async () => null),
}))

vi.mock('@/lib/recap/encode', () => ({
  canMakeVideos: vi.fn(async () => true),
  renderRecapVideo: vi.fn(),
  renderRecapImage: vi.fn(),
}))

const dayMap = toDayMap([
  ['2025-06-01', ['ES']],
  ['2026-03-10', ['FR']],
  ['2026-03-11', ['FR']],
  ['2026-05-01', ['JP']],
])
const slides = buildRecapSlides(dayMap, 2026, null)

function renderPlayer(signedIn: boolean) {
  return render(
    <RecapPlayer
      open
      onOpenChange={() => {}}
      year={2026}
      slides={slides}
      signedIn={signedIn}
      defaultTheme="dark"
      source="export_card"
    />
  )
}

beforeEach(() => {
  vi.mocked(trackEvent).mockClear()
  HTMLCanvasElement.prototype.getContext = (() =>
    null) as unknown as typeof HTMLCanvasElement.prototype.getContext
})

describe('RecapButton', () => {
  it('names the year and plays the recap', async () => {
    const onPlay = vi.fn()
    render(<RecapButton year={2026} onPlay={onPlay} />)
    await userEvent.click(
      screen.getByRole('button', { name: 'Play your 2026 recap' })
    )
    expect(onPlay).toHaveBeenCalled()
  })
})

describe('RecapPlayer', () => {
  it('tracks opening with how many slides there are', () => {
    renderPlayer(true)
    expect(trackEvent).toHaveBeenCalledWith('recap_open', {
      year: 2026,
      slides: slides.length,
      signedIn: true,
      source: 'export_card',
    })
  })

  it('shows signed-out visitors the intro, then asks them to sign in', async () => {
    renderPlayer(false)
    expect(screen.queryByRole('button', { name: /Save all/ })).toBeNull()
    expect(screen.getByText('My 2026 in travel.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Next slide' }))

    const link = screen.getByRole('link', { name: 'Sign in to watch it all' })
    expect(link).toHaveAttribute(
      'href',
      '/sign-in?next=%2Fcreate%3Frecap%3D2026'
    )
    expect(
      screen.getByText(
        `${slides.length - 1} more slides: your days abroad, top country, busiest month and longest trip. Save each one as a clip for your story.`
      )
    ).toBeInTheDocument()

    link.addEventListener('click', (event) => event.preventDefault())
    await userEvent.click(link)
    expect(trackEvent).toHaveBeenCalledWith('recap_teaser_click', {
      year: 2026,
      slides: slides.length,
    })
  })

  it('replays the intro from the sign-in gate', async () => {
    renderPlayer(false)
    await userEvent.click(screen.getByRole('button', { name: 'Next slide' }))
    await userEvent.click(screen.getByRole('button', { name: 'Replay' }))
    expect(
      screen.queryByRole('link', { name: 'Sign in to watch it all' })
    ).toBeNull()
    expect(screen.getByText('My 2026 in travel.')).toBeInTheDocument()
  })

  it('lets signed-in people step through every slide and save the clips', async () => {
    renderPlayer(true)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: `Save all ${slides.length} clips` })
      ).toBeEnabled()
    )
    expect(screen.getByRole('button', { name: 'This clip' })).toBeEnabled()

    for (let i = 1; i < slides.length; i++) {
      await userEvent.click(screen.getByRole('button', { name: 'Next slide' }))
    }
    expect(
      screen.getByText("That's my 2026: 2 countries, 3 days abroad, 2 trips.")
    ).toBeInTheDocument()
    expect(trackEvent).toHaveBeenCalledWith('recap_complete', {
      year: 2026,
      slides: slides.length,
    })
    expect(
      screen.queryByRole('link', { name: 'Sign in to watch it all' })
    ).toBeNull()
  })

  it('switches between a dark and a light background', async () => {
    renderPlayer(true)
    await userEvent.click(
      screen.getByRole('button', { name: 'Use a light background' })
    )
    expect(
      screen.getByRole('button', { name: 'Use a dark background' })
    ).toBeInTheDocument()
  })
})
