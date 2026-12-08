import { render, screen, within } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { NO_SOCIAL_PROOF, type SocialProof } from '@/lib/social-proof'
import { TESTIMONIALS } from '@/lib/testimonials'
import { HomepageFeedback, HomepageProofLine } from './HomepageFeedback'

vi.mock('@/components/AnimatedSection', () => ({
  AnimatedSection: ({
    children,
    className,
  }: PropsWithChildren<{ className?: string }>) => (
    <div className={className}>{children}</div>
  ),
}))

const proof: SocialProof = {
  rating: { average: 4.96, count: 17 },
  downloads: 2188,
  calendars: 1588,
}

describe('HomepageProofLine', () => {
  it('shows the rating and downloads, rounded down', () => {
    const { container } = render(<HomepageProofLine proof={proof} />)

    expect(container).toHaveTextContent(
      '4.9 from 17 in-app ratings·2,100+ images downloaded'
    )
    expect(screen.getByRole('img')).toHaveAccessibleName('4 out of 5 stars')
  })

  it('shows downloads alone when there are too few ratings', () => {
    const { container } = render(
      <HomepageProofLine proof={{ ...proof, rating: null }} />
    )

    expect(container).toHaveTextContent(/^2,100\+ images downloaded$/)
  })

  it('renders nothing without numbers', () => {
    const { container } = render(<HomepageProofLine proof={NO_SOCIAL_PROOF} />)

    expect(container).toBeEmptyDOMElement()
  })
})

describe('HomepageFeedback', () => {
  it('shows the totals', () => {
    render(<HomepageFeedback proof={proof} />)

    expect(screen.getByText('average of 17 ratings')).toBeInTheDocument()
    expect(screen.getByText('2,100+')).toBeInTheDocument()
    expect(screen.getByText('images downloaded')).toBeInTheDocument()
    expect(screen.getByText('1,500+')).toBeInTheDocument()
    expect(screen.getByText('travel calendars made')).toBeInTheDocument()
  })

  it('leaves out the totals it has no numbers for', () => {
    render(<HomepageFeedback proof={NO_SOCIAL_PROOF} />)

    expect(screen.queryByText('images downloaded')).not.toBeInTheDocument()
    expect(screen.getAllByRole('blockquote')).toHaveLength(TESTIMONIALS.length)
  })

  it('shows each quote with its date and what changed', () => {
    render(<HomepageFeedback proof={proof} />)

    const quotes = screen.getAllByRole('figure')
    expect(quotes).toHaveLength(TESTIMONIALS.length)
    TESTIMONIALS.forEach((testimonial, idx) => {
      const card = quotes[idx].parentElement!
      expect(within(card).getByRole('blockquote')).toHaveTextContent(
        `“${testimonial.quote}”`
      )
      expect(card).toHaveTextContent(testimonial.change)
    })
    expect(screen.getByText('In-app feedback, Dec 4, 2026')).toBeInTheDocument()
  })
})
