import { AnimatedSection } from '@/components/AnimatedSection'
import { ProductName } from '@/components/ProductName'
import StarRating from '@/components/StarRating'
import { StandardCard } from '@/components/ui/card-variants'
import {
  formatAtLeast,
  formatAverageRating,
  type SocialProof,
} from '@/lib/social-proof'
import { formatSentOn, TESTIMONIALS } from '@/lib/testimonials'

const STAT_COLUMNS = ['', 'sm:grid-cols-1', 'sm:grid-cols-2', 'sm:grid-cols-3']

function filledStars(average: number) {
  return Math.floor(Number(formatAverageRating(average)))
}

export function HomepageProofLine({ proof }: { proof: SocialProof }) {
  const { rating, downloads } = proof
  if (!rating && downloads === null) return null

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
      {rating && downloads !== null && (
        <span aria-hidden="true" className="hidden sm:inline">
          ·
        </span>
      )}
      {downloads !== null && (
        <span>{formatAtLeast(downloads)} images downloaded</span>
      )}
    </p>
  )
}

export function HomepageFeedback({ proof }: { proof: SocialProof }) {
  const stats = [
    proof.rating && {
      value: formatAverageRating(proof.rating.average),
      label: `average of ${proof.rating.count} ratings`,
      stars: filledStars(proof.rating.average),
    },
    proof.downloads !== null && {
      value: formatAtLeast(proof.downloads),
      label: 'images downloaded',
    },
    proof.calendars !== null && {
      value: formatAtLeast(proof.calendars),
      label: 'travel calendars made',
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
              delay={idx * 0.1}
              className="h-full"
            >
              <StandardCard className="h-full gap-0 px-8 py-8">
                <figure className="flex-1">
                  {testimonial.rating !== null && (
                    <StarRating value={testimonial.rating} size="sm" />
                  )}
                  <blockquote className="mt-4 text-gray-900 dark:text-zinc-100 text-xl font-serif leading-relaxed">
                    &ldquo;{testimonial.quote}&rdquo;
                  </blockquote>
                  <figcaption className="mt-4 text-sm text-gray-500 dark:text-zinc-500">
                    In-app feedback, {formatSentOn(testimonial.sentOn)}
                  </figcaption>
                </figure>
                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-white/8">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-zinc-500">
                    What we changed
                  </p>
                  <p className="mt-2 text-gray-600 dark:text-zinc-400 leading-relaxed">
                    {testimonial.change}
                  </p>
                </div>
              </StandardCard>
            </AnimatedSection>
          </li>
        ))}
      </ul>
    </section>
  )
}
