import { render, screen, within } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { FEEDBACK_TAG_LABELS } from '@/lib/feedback/types'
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
  makers: 1588,
}

describe('HomepageProofLine', () => {
  it('shows the rating and how many people made a Yearly, rounded down', () => {
    const { container } = render(<HomepageProofLine proof={proof} />)

    expect(container).toHaveTextContent(
      '4.9 from 17 in-app ratings·1,500+ people have made their Yearly'
    )
    expect(screen.getByRole('img')).toHaveAccessibleName('4 out of 5 stars')
  })

  it('shows the people count alone when there are too few ratings', () => {
    const { container } = render(
      <HomepageProofLine proof={{ ...proof, rating: null }} />
    )

    expect(container).toHaveTextContent(
      /^1,500\+ people have made their Yearly$/
    )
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
    expect(screen.getByText('1,500+')).toBeInTheDocument()
    expect(
      screen.getByText('people have made their Yearly')
    ).toBeInTheDocument()
    expect(screen.getByText('2,100+')).toBeInTheDocument()
    expect(screen.getByText('images downloaded')).toBeInTheDocument()
  })

  it('leaves out the totals it has no numbers for', () => {
    render(<HomepageFeedback proof={NO_SOCIAL_PROOF} />)

    expect(screen.queryByText('images downloaded')).not.toBeInTheDocument()
    expect(screen.getAllByRole('figure')).toHaveLength(TESTIMONIALS.length)
  })

  it('shows quotes in quote marks and picked topics as a list', () => {
    render(<HomepageFeedback proof={proof} />)

    const cards = screen.getAllByRole('figure')
    TESTIMONIALS.forEach((testimonial, idx) => {
      const card = within(cards[idx])
      if (testimonial.tags) {
        expect(card.queryByRole('blockquote')).not.toBeInTheDocument()
        expect(
          card.getAllByRole('listitem').map((item) => item.textContent)
        ).toEqual(testimonial.tags.map((tag) => FEEDBACK_TAG_LABELS[tag]))
      } else {
        expect(card.getByRole('blockquote')).toHaveTextContent(
          `“${testimonial.quote}”`
        )
      }
      expect(card.getByRole('img')).toHaveAccessibleName('5 out of 5 stars')
    })
  })

  it('captions each card with the country and day', () => {
    render(<HomepageFeedback proof={proof} />)

    expect(screen.getByText('Philippines · Dec 4, 2026')).toBeInTheDocument()
    expect(screen.getByText('Singapore · Nov 27, 2026')).toBeInTheDocument()
  })

  it('has no "what we changed" notes', () => {
    render(<HomepageFeedback proof={proof} />)

    expect(screen.queryByText(/what we changed/i)).not.toBeInTheDocument()
  })
})
