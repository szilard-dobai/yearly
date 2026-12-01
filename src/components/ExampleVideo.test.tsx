import { EXAMPLE_VIDEOS } from '@/lib/example-videos'
import { HOMEPAGE_EXAMPLES } from '@/lib/homepage-examples'
import { act, renderWithSettings, screen } from '@/test/test-utils'
import { useReducedMotion } from 'motion/react'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from 'vitest'
import { ExampleVideo } from './ExampleVideo'

vi.mock('motion/react', () => ({ useReducedMotion: vi.fn(() => false) }))

let reportIntersection: (isIntersecting: boolean) => void

class MockIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    reportIntersection = (isIntersecting) =>
      callback(
        [{ isIntersecting } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver
      )
  }
  observe() {}
  disconnect() {}
}

const [YEAR_EXAMPLE] = HOMEPAGE_EXAMPLES
const label = 'An example video'

function video() {
  return screen.getByRole('figure', { name: label }).querySelector('video')!
}

describe('ExampleVideo', () => {
  let play: MockInstance<HTMLMediaElement['play']>

  beforeEach(() => {
    localStorage.clear()
    vi.mocked(useReducedMotion).mockReturnValue(false)
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)
    play = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('is a real video file that loads nothing until it nears the screen', () => {
    renderWithSettings(
      <ExampleVideo kind="year" poster={YEAR_EXAMPLE} label={label} />
    )

    expect(video()).toHaveAttribute('src', EXAMPLE_VIDEOS.year.light)
    expect(video()).toHaveAttribute('preload', 'none')
    expect(play).not.toHaveBeenCalled()
  })

  it('plays the dark version for a dark colour scheme once it nears the screen', () => {
    localStorage.setItem(
      'countries-in-year-settings',
      JSON.stringify({ colorScheme: 'dark' })
    )
    renderWithSettings(
      <ExampleVideo kind="stats" poster={YEAR_EXAMPLE} label={label} />
    )

    act(() => reportIntersection(true))

    expect(video()).toHaveAttribute('src', EXAMPLE_VIDEOS.stats.dark)
    expect(video()).toHaveAttribute('poster', YEAR_EXAMPLE.dark.src)
    expect(video().muted).toBe(true)
    expect(play).toHaveBeenCalled()
  })

  it('stays on its poster with controls when motion is reduced', () => {
    vi.mocked(useReducedMotion).mockReturnValue(true)
    renderWithSettings(
      <ExampleVideo kind="month" poster={YEAR_EXAMPLE} label={label} />
    )

    act(() => reportIntersection(true))

    expect(video()).toHaveAttribute('controls')
    expect(play).not.toHaveBeenCalled()
  })
})
