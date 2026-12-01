import { EXAMPLE_VIDEOS } from '@/lib/example-videos'
import { joinWaitlist } from '@/lib/waitlist/client'
import { isVideoSalesEnabled } from '@/lib/videos/enabled'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import VideosPage, { generateMetadata } from './page'

vi.mock('@/components/Header', () => ({ default: () => null }))

vi.mock('@/components/ExampleVideo', () => ({
  ExampleVideo: ({ label }: { label: string }) => <figure aria-label={label} />,
}))

vi.mock('@/lib/waitlist/client', () => ({
  joinWaitlist: vi.fn(),
}))

vi.mock('@/lib/videos/enabled', () => ({
  isVideoSalesEnabled: vi.fn(() => false),
}))

function videoSchema(container: HTMLElement) {
  const script = container.querySelector('script[type="application/ld+json"]')
  return JSON.parse(script?.textContent ?? '{}')
}

describe('videos page', () => {
  beforeEach(() => {
    vi.mocked(joinWaitlist).mockReset()
    vi.mocked(isVideoSalesEnabled).mockReturnValue(false)
  })

  it('is indexed at its own address', () => {
    const metadata = generateMetadata()
    expect(metadata.alternates?.canonical).toBe('/videos')
    expect(metadata.title).toBe('Your year in travel, animated')
  })

  it('describes each example video for search, with its MP4 and poster', () => {
    const { container } = render(<VideosPage />)
    const videos = videoSchema(container)['@graph']

    expect(videos).toHaveLength(3)
    for (const video of videos) {
      expect(video['@type']).toBe('VideoObject')
      expect(video.contentUrl).toMatch(/\/examples\/travel-.+\.mp4$/)
      expect(video.thumbnailUrl).toMatch(/\/examples\/travel-.+\.jpg$/)
      expect(video.uploadDate).toMatch(/^\d{4}-\d{2}-\d{2}T/)
      expect(video.duration).toMatch(/^PT\d+S$/)
      expect(video.name).toBeTruthy()
      expect(video.description).toBeTruthy()
    }
  })

  it('has every example video file it points to', () => {
    for (const video of Object.values(EXAMPLE_VIDEOS)) {
      for (const file of [video.light, video.dark]) {
        expect(existsSync(path.join(process.cwd(), 'public', file))).toBe(true)
      }
    }
  })

  it('shows the packs, the price and the launch date', () => {
    render(<VideosPage />)

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Your year in travel, animated.',
      })
    ).toBeInTheDocument()
    expect(screen.getByText('Coming in early December')).toBeInTheDocument()
    expect(screen.getByText('Free instead of $2.99')).toBeInTheDocument()
    expect(
      screen.getByText(
        'for your first video when you join the list before launch'
      )
    ).toBeInTheDocument()
    expect(
      screen.getByText(/After that, \$2\.99 per pack, paid once\./)
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Year pack' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Month pack' })
    ).toBeInTheDocument()
    expect(screen.getAllByRole('figure')).toHaveLength(3)
  })

  it('says the images stay free', () => {
    render(<VideosPage />)

    expect(
      screen.getByText(/Your calendar and stats images stay free\./)
    ).toBeInTheDocument()
  })

  it('states the refund policy and who takes the payment', () => {
    render(<VideosPage />)

    expect(
      screen.getByRole('heading', { name: 'Price and refunds' })
    ).toBeInTheDocument()
    expect(screen.getByText(/we'll fix it or refund you/)).toBeInTheDocument()
    expect(
      screen.getByText(/the EU's 14-day right to cancel ends/)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Payments are handled by Polar/)
    ).toBeInTheDocument()
  })

  it('adds people to the waitlist with the free first video', async () => {
    vi.mocked(joinWaitlist).mockResolvedValue()
    const user = userEvent.setup()
    render(<VideosPage />)

    await user.type(
      screen.getByLabelText(/Join the list to get your/),
      'traveler@example.com'
    )
    await user.click(screen.getByRole('button', { name: 'Save my free video' }))

    expect(joinWaitlist).toHaveBeenCalledWith({
      email: 'traveler@example.com',
      feature: 'animated_video',
      context: { launchOffer: 'first_video_free' },
    })
    expect(await screen.findByRole('status')).toHaveTextContent(
      "You're on the list."
    )
  })

  it('shows what went wrong when joining fails', async () => {
    vi.mocked(joinWaitlist).mockRejectedValue(
      new Error('Too many requests, please try again later')
    )
    const user = userEvent.setup()
    render(<VideosPage />)

    await user.type(
      screen.getByLabelText(/Join the list to get your/),
      'traveler@example.com'
    )
    await user.click(screen.getByRole('button', { name: 'Save my free video' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many requests, please try again later'
    )
  })

  describe('once video sales are open', () => {
    beforeEach(() => {
      vi.mocked(isVideoSalesEnabled).mockReturnValue(true)
    })

    it('sells the packs instead of taking sign-ups', () => {
      render(<VideosPage />)

      expect(screen.getByText('New')).toBeInTheDocument()
      expect(screen.getByText('per pack, paid once')).toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: 'Add your trips to preview yours' })
      ).toHaveAttribute('href', '/create')
      expect(
        screen.getByText(
          /On the waitlist\? Your first video is free until 31 January 2027\./
        )
      ).toBeInTheDocument()
      expect(
        screen.queryByLabelText(/Join the list to get your/)
      ).not.toBeInTheDocument()
      expect(screen.queryByText(/Coming in/)).not.toBeInTheDocument()
      expect(screen.queryByText(/Join the list/)).not.toBeInTheDocument()
    })

    it('answers how to buy and when the free video ends', () => {
      render(<VideosPage />)

      expect(
        screen.getByRole('heading', { name: 'How do I get one?' })
      ).toBeInTheDocument()
      expect(
        screen.getByText(
          /Sign in with the email you joined with by 31 January 2027/
        )
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('heading', { name: 'When can I buy one?' })
      ).not.toBeInTheDocument()
    })

    it('ends with a link to make the video', () => {
      render(<VideosPage />)

      expect(
        screen.getByRole('heading', { name: 'Watch your own year fill up' })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: 'Add your trips' })
      ).toHaveAttribute('href', '/create')
    })

    it('describes the page for search without the waitlist', () => {
      const { description } = generateMetadata()

      expect(description).toContain('Preview yours free')
      expect(description).not.toContain('Join the list')
    })
  })
})
