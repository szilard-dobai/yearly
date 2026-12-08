import { AnimatedSection } from '@/components/AnimatedSection'
import { Flag } from '@/components/Emoji'
import { ProductName } from '@/components/ProductName'
import StarRating from '@/components/StarRating'
import { StandardCard } from '@/components/ui/card-variants'
import { getCountryByCode } from '@/lib/countries'
import { FEEDBACK_TAG_LABELS } from '@/lib/feedback/types'
import {
  formatAtLeast,
  formatAverageRating,
  type SocialProof,
} from '@/lib/social-proof'
import {
  formatSentOn,
  TESTIMONIALS,
  type Testimonial,
} from '@/lib/testimonials'

const STAT_COLUMNS = ['', 'sm:grid-cols-1', 'sm:grid-cols-2', 'sm:grid-cols-3']

function filledStars(average: number) {
  return Math.floor(Number(formatAverageRating(average)))
}

export function HomepageProofLine({ proof }: { proof: SocialProof }) {
  const { rating, makers } = proof
  if (!rating && makers === null) return null

  return (
    <p className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-x-3 gap-y-1.5 text-sm text-gray-600 dark:text-zinc-400">
      {rating && (
        <span className="inline-flex items-center gap-2">
          <StarRating value={filledStars(rating.average)} size="sm" />
          <span>
            {formatAverageRating(rating.average)} from {rating.count} in-app
            ratings
          </span>
        </span>
      )}
      {rating && makers !== null && (
        <span aria-hidden="true" className="hidden sm:inline">
          ·
        </span>
      )}
      {makers !== null && (
        <span>{formatAtLeast(makers)} people have made their Yearly</span>
      )}
    </p>
  )
}

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  const { quote, tags, rating, sentOn, country } = testimonial

  return (
    <StandardCard className="h-full gap-0 px-7 py-7">
      <figure className="flex h-full flex-col">
        <StarRating value={rating} size="sm" />
        {tags ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-gray-200 dark:border-white/8 bg-gray-50 dark:bg-[#1a1a1a] px-3 py-1 text-sm text-gray-700 dark:text-zinc-300"
              >
                {FEEDBACK_TAG_LABELS[tag]}
              </li>
            ))}
          </ul>
        ) : (
          <blockquote className="mt-4 text-gray-900 dark:text-zinc-100 text-xl font-serif leading-relaxed">
            &ldquo;{quote}&rdquo;
          </blockquote>
        )}
        <figcaption className="mt-auto flex items-center gap-2 pt-5 text-sm text-gray-500 dark:text-zinc-500">
          <Flag code={country} className="text-base" />
          <span>
            {getCountryByCode(country)?.name ?? country} ·{' '}
            {formatSentOn(sentOn)}
          </span>
        </figcaption>
      </figure>
    </StandardCard>
  )
}

export function HomepageFeedback({ proof }: { proof: SocialProof }) {
  const stats = [
    proof.rating && {
      value: formatAverageRating(proof.rating.average),
      label: `average of ${proof.rating.count} ratings`,
      stars: filledStars(proof.rating.average),
    },
    proof.makers !== null && {
      value: formatAtLeast(proof.makers),
      label: 'people have made their Yearly',
    },
    proof.downloads !== null && {
      value: formatAtLeast(proof.downloads),
      label: 'images downloaded',
    },
  ].filter((stat) => !!stat)

  return (
    <section className="py-24" aria-labelledby="feedback-heading">
      <AnimatedSection
        animation="fadeInUpOnView"
        className="text-center max-w-2xl mx-auto mb-12"
      >
        <h2
          id="feedback-heading"
          className="mb-4 text-gray-900 dark:text-zinc-100 text-4xl font-serif font-normal text-balance"
        >
          What people tell us
        </h2>
        <p className="text-gray-600 dark:text-zinc-400 text-lg leading-relaxed">
          Everything here was sent through the feedback form in{' '}
          <ProductName spaceAfter={false} />. We&apos;re two people in
          Timișoara, Romania, and we read every message.
        </p>
      </AnimatedSection>

      {stats.length > 0 && (
        <AnimatedSection
          animation="fadeInUpOnView"
          className="max-w-4xl mx-auto mb-6"
        >
          <StandardCard className="gap-0 py-0">
            <dl
              className={`grid divide-y sm:divide-y-0 sm:divide-x divide-gray-200 dark:divide-white/8 ${STAT_COLUMNS[stats.length]}`}
            >
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col items-center gap-1 px-6 py-5 sm:py-7 text-center"
                >
                  <dt className="order-2 text-gray-600 dark:text-zinc-400">
                    {stat.label}
                  </dt>
                  <dd className="order-1 flex items-center gap-2.5 text-gray-900 dark:text-zinc-100 text-4xl font-serif">
                    {stat.value}
                    {stat.stars !== undefined && (
                      <StarRating value={stat.stars} size="sm" />
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </StandardCard>
        </AnimatedSection>
      )}

      <ul className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        {TESTIMONIALS.map((testimonial, idx) => (
          <li key={testimonial.sentOn}>
            <AnimatedSection
              animation="fadeInUpOnViewWithDelay"
              delay={(idx % 2) * 0.1}
              className="h-full"
            >
              <TestimonialCard testimonial={testimonial} />
            </AnimatedSection>
          </li>
        ))}
      </ul>
    </section>
  )
}
