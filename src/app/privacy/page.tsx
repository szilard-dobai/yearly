import { ProductName, withProductName } from '@/components/ProductName'
import Header from '@/components/Header'
import { formatPageUpdated, PAGE_UPDATED } from '@/lib/page-updated'
import { isVideoSalesEnabled } from '@/lib/videos/enabled'
import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Privacy',
  description:
    'What Yearly stores, what it sends to its servers, and how to get your data deleted.',
  alternates: { canonical: '/privacy' },
}

const LAST_UPDATED = formatPageUpdated(PAGE_UPDATED.privacy)
const CONTACT_EMAIL = 'hello@yearly.world'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-serif text-2xl font-normal text-gray-900 dark:text-zinc-100">
        {withProductName(title)}
      </h2>
      {children}
    </section>
  )
}

function List({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5">{children}</ul>
}

const linkClassName =
  'underline underline-offset-2 hover:text-gray-900 dark:hover:text-zinc-100'

const email = (
  <a href={`mailto:${CONTACT_EMAIL}`} className={linkClassName}>
    {CONTACT_EMAIL}
  </a>
)

export default function PrivacyPage() {
  const videos = isVideoSalesEnabled()

  return (
    <>
      <Header />
      <main className="container mx-auto px-3 py-12 md:py-16">
        <article className="mx-auto max-w-2xl space-y-10 leading-relaxed text-gray-700 dark:text-zinc-300">
          <header className="space-y-3">
            <h1 className="font-serif text-4xl font-normal text-gray-900 md:text-5xl dark:text-zinc-100">
              Privacy
            </h1>
            <p className="text-sm text-gray-500 dark:text-zinc-500">
              Last updated {LAST_UPDATED}
            </p>
            <p>
              <ProductName /> is a small, independent project. This page
              explains what <ProductName /> stores, what it sends to our
              servers, and how to get your data deleted. Accounts are optional,
              there are no ads, and we don&apos;t sell your data.
            </p>
          </header>

          <Section title="Who we are">
            <p>
              <ProductName /> is run by Szilard Dobai, in Romania, who is
              responsible for your data (the controller, in data protection
              terms). For anything on this page, email {email}.
            </p>
          </Section>

          <Section title="Your trips">
            <p>
              If you don&apos;t sign in, the trips and settings you add are
              saved only in your browser&apos;s local storage, on your device.
              We never receive the dates of your trips.
            </p>
            <p>
              If you sign in, we also save your trips to your account: the
              countries and the days you were in each. That&apos;s how your
              calendar shows up on your other devices. Your settings stay on
              each device.
            </p>
            <p>
              While you&apos;re signed in, you can also add a short note to any
              day, such as the event or where you&apos;re staying. Notes are
              saved to your account with your trips, and on each device
              you&apos;re signed in on. They&apos;re never included in exported
              images, videos, usage events or error reports.
            </p>
            <p>
              Images you export are always created in your browser rather than
              uploaded to us.
            </p>
          </Section>

          <Section title="Your account">
            <p>An account is optional. If you create one, we store:</p>
            <List>
              <li>your email address, which you sign in with</li>
              <li>your saved trips and day notes, as described above</li>
              <li>
                for each device you&apos;re signed in on, when you signed in,
                when that session ends and your browser&apos;s user agent. We
                don&apos;t store your IP address with your sessions.
              </li>
              <li>
                if you sign in with Google, the name on your Google account,
                which we use only for the initials on your account icon, and a
                link between your <ProductName /> account and your Google
                account. We don&apos;t keep your Google profile photo or any
                access to your Google account.
              </li>
            </List>
            <p>
              When you sign in by email, we send you a 6-digit code. We store
              only a scrambled copy of it, and it expires after 10 minutes.
            </p>
            <p>
              When you sign in, sign out or delete your account, we count these
              requests from your IP address so we can block repeated sign-in
              attempts. We store only a scrambled copy of the address, and
              delete it within 2 days.
            </p>
            <p>
              We use your email address to sign you in and to reply if you write
              to us. We don&apos;t send newsletters or marketing to it.
            </p>
            <p>
              Each new account is posted to a private Slack channel with whether
              you signed up by email or with Google, and your country. It never
              includes your email address or name.
            </p>
            <p>
              You stay signed in on a device until you sign out, or until you
              haven&apos;t opened <ProductName /> there for 60 days. Signing out
              removes your trips and notes from that device. They stay saved in
              your account.
            </p>
          </Section>

          <Section title="Usage events">
            <p>
              We record what people do in <ProductName spaceAfter={false} />,
              such as opening a page, adding a trip or exporting an image. Each
              event includes:
            </p>
            <List>
              <li>a random ID created in your browser</li>
              <li>
                what happened and when, with details such as the year or how
                many days you added
              </li>
              <li>your device type: mobile, tablet or desktop</li>
              <li>
                your approximate location (country and region), which our host
                works out from your IP address. We don&apos;t store the IP
                address itself.
              </li>
            </List>
            <p>
              When you add or remove a trip, the event includes the country and
              how many days, but not the dates. When you export or download an
              image, the event includes the countries you logged that year, how
              many days you logged in each and how many separate trips that
              makes, so we can see which countries are most popular and how long
              people travel for. It never includes dates. When you add or remove
              a day note, the event records only that it happened, never the
              note or the day. We may publish totals across all <ProductName />{' '}
              users, such as the most visited countries. These totals never
              identify anyone.
            </p>
            <p>
              When you open a page, the event also records how you found{' '}
              <ProductName spaceAfter={false} />:
            </p>
            <List>
              <li>
                the address of the site or app that sent you, if your browser
                shares it, without the part after a &quot;?&quot; or
                &quot;#&quot;
              </li>
              <li>
                any campaign tags in the link you followed, such as
                utm_source=instagram
              </li>
              <li>
                your browser&apos;s user agent, a line of text every browser
                sends to websites. It names your browser and its version, your
                operating system, sometimes your phone model, and the app
                you&apos;re in if you opened <ProductName /> inside an app such
                as Instagram or TikTok. We also store the name of that app.
              </li>
            </List>
            <p>
              We also use Vercel Web Analytics and Speed Insights to count page
              views and measure loading speed. They don&apos;t use cookies.
            </p>
            <p>
              To stop recording your visits in this browser, turn off{' '}
              <span className="font-medium">Share usage stats</span> in the
              app&apos;s settings. That also stops Vercel Web Analytics and
              Speed Insights.
            </p>
            <p>
              While you&apos;re signed in, each event also includes your account
              ID, which links it to your account. When you sign in, sign out or
              delete your account, the event records that it happened and how,
              such as by email code or Google. The first time a device syncs
              with your account, it records whether you added that device&apos;s
              trips to your account. These events never include your email
              address.
            </p>
          </Section>

          <Section title="Error reports">
            <p>
              When something breaks, <ProductName /> sends an error report to
              Sentry so we can fix it. A report says what went wrong and where
              in our code, with your browser, operating system and device type.
              For about 1 in 10 visits, <ProductName /> also sends page timings,
              which show how long pages and requests took.
            </p>
            <p>
              Reports and timings don&apos;t include your IP address, your email
              address, cookies or the contents of requests, such as your trips.
              Sentry works out an approximate location, such as the city, from
              the connection a report came from, and keeps that instead of the
              IP address.
            </p>
            <p>
              Turning off <span className="font-medium">Share usage stats</span>{' '}
              stops page timings from this browser, but not error reports.
            </p>
          </Section>

          <Section title="Feedback">
            <p>
              If you send feedback, we store your rating, your message and any
              topics you picked, with the random ID, your account ID if
              you&apos;re signed in, your browser&apos;s user agent, your device
              type and approximate location. We get a Slack notification with
              your rating, message, topics, device type and country.
            </p>
            <p>
              We may show star ratings, short quotes and the topics you picked
              on yearly.world and our social media, with the flag of the country
              you sent them from. We quote your words as you wrote them, and
              leave out anything that could identify you.
            </p>
          </Section>

          <Section title="How you heard about Yearly">
            <p>
              After you download an image, we may ask how you heard about{' '}
              <ProductName spaceAfter={false} />. If you answer, we store your
              answer as a usage event, along with the note you typed if you
              chose Other. If you answer or close the question, we won&apos;t
              ask again in that browser.
            </p>
          </Section>

          <Section title="Animated video waitlist">
            <p>
              If you join the waitlist for animated videos, we store your email
              address with the random ID, the video and price you were shown,
              the launch offer we made you, your device type and approximate
              location.
            </p>
            <p>
              We only use your email to tell you when animated videos are
              available. We won&apos;t send newsletters or marketing. The Slack
              notification we get about a new sign-up doesn&apos;t include your
              email. Ask us and we&apos;ll delete it.
            </p>
            <p>
              Resend sends that email for us. It has an unsubscribe link, which
              deletes your email from the list. When it goes out, we record when
              it was sent and Resend&apos;s ID for it.
            </p>
            {videos && (
              <p>
                Everyone on the waitlist gets their first video free. To make
                that work, we copied the waitlist emails to our accounts
                database. When you sign in with one of them, your free video is
                waiting. If you don&apos;t use it, we delete the copy when the
                free video expires. If you do, we keep it with your videos as a
                record of the free video, until you delete your account.
              </p>
            )}
            {videos && (
              <p>
                We sometimes offer a free video directly, for example in a
                message. If you give us your email for it, we save it the same
                way: until the last day we gave you if you don&apos;t use it,
                and with your videos if you do.
              </p>
            )}
          </Section>

          {videos && (
            <Section title="Animated videos">
              <p>When you buy a video pack or use a free one, we store:</p>
              <List>
                <li>
                  which pack you chose, and the year or month it&apos;s for
                </li>
                <li>
                  the trips in that year or month (which countries, on which
                  days) and the day your week starts, which we make the videos
                  from. Each update stores the trips it was made from too.
                </li>
                <li>
                  the order: when you placed it, whether it&apos;s paid, the
                  amount and currency, and Polar&apos;s IDs for the checkout and
                  the order
                </li>
                <li>the finished videos</li>
              </List>
              <p>
                Polar sells the videos to you as our merchant of record. Its
                checkout collects your payment details, billing country and
                address, works out the tax and sends your receipt. Polar decides
                how it uses that data, under{' '}
                <a
                  href="https://polar.sh/legal/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClassName}
                >
                  its own privacy policy
                </a>
                . We send Polar your email address and account ID so the
                checkout is filled in and the order is linked to your account,
                and your IP address so it can show the right currency and tax.
                We never see your card details.
              </p>
              <p>
                To make the videos, Vercel runs a short-lived computer in
                Frankfurt, Germany, that turns your trips into video files, and
                stores the files privately in Frankfurt. Only you can download
                them, through links that stop working after 10 minutes. We email
                you when they&apos;re ready.
              </p>
            </Section>
          )}

          <Section title="Year-end reminder">
            <p>
              After you export an image, <ProductName /> can remind you on 1
              December, when year-in-review season starts. You can choose how:
            </p>
            <List>
              <li>
                <span className="font-medium">Apple or Outlook calendar:</span>{' '}
                your browser creates a calendar file.
              </li>
              <li>
                <span className="font-medium">Google Calendar:</span> we open
                Google Calendar with the event filled in, and you save it to
                your own calendar.
              </li>
              <li>
                <span className="font-medium">Email:</span> we store your email
                address with the year, the random ID, your device type,
                approximate location and when you signed up.
              </li>
            </List>
            <p>
              When you add the reminder to a calendar, we store the random ID,
              which calendar, the year, your device type and approximate
              location. We never see anything in your calendar.
            </p>
            <p>
              We use your email only to send you one reminder, on 1 December of
              that year, and never for newsletters or marketing. Our email
              service, Resend, sends it for us. Ask us and we&apos;ll delete
              your email at any time.
            </p>
            <p>
              Each new reminder, by email or calendar, is posted to a private
              Slack channel with your country, your device type and how you set
              it. Our usage events record when you open the reminder options or
              add the reminder to a calendar, and which calendar. Neither ever
              includes your email address.
            </p>
          </Section>

          <Section title="If you write to us">
            <p>
              If you email {CONTACT_EMAIL} or message @yearly.world on
              Instagram, we get your email address or Instagram name and what
              you wrote. We use them to reply and to help with what you asked.
              Instagram messages are also covered by Instagram&apos;s own
              privacy policy.
            </p>
          </Section>

          <Section title="Why we use your data">
            <p>
              Data protection law asks for a legal basis for each use of your
              data. These are ours:
            </p>
            <List>
              <li>
                Usage events, Vercel Web Analytics and Speed Insights, reminders
                added to a calendar, feedback and how you heard about{' '}
                <ProductName spaceAfter={false} />: our legitimate interest in
                understanding how <ProductName /> is used and improving it. You
                can object at any time, for example by turning off Share usage
                stats.
              </li>
              <li>
                The video waitlist and the year-end reminder email: your
                consent. You can withdraw it at any time.
              </li>
              <li>
                Your account, saved trips and day notes: providing the account
                you asked for.
              </li>
              <li>
                Sign-in sessions, sign-in codes and limits on sign-in attempts:
                our legitimate interest in keeping accounts secure.
              </li>
              {videos && (
                <li>
                  Video orders, the trips they&apos;re made from and the
                  finished videos: selling and delivering what you bought.
                </li>
              )}
              <li>
                Error reports and page timings: our legitimate interest in
                keeping <ProductName /> working.
              </li>
              <li>
                Slack notifications: our legitimate interest in reading feedback
                and keeping track of sign-ups.
              </li>
              <li>
                Emails and messages you send us: our legitimate interest in
                answering you.
              </li>
            </List>
          </Section>

          <Section title="How long we keep it">
            <List>
              <li>
                Usage events: in full for 26 months. After that we remove the
                random ID, your account ID, your region, the user agent, the app
                you opened <ProductName /> in, the site that sent you, campaign
                tags and any note you typed, and keep only the day each event
                happened. We delete what&apos;s left after 5 years.
              </li>
              <li>
                Reminders added to a calendar: in full for 26 months, then
                without the random ID and region. We delete them after 5 years.
              </li>
              <li>
                Feedback: in full for 26 months, then without the random ID,
                account ID, user agent and region. We delete it after 5 years.
              </li>
              <li>
                Year-end reminder emails: until the end of the year the reminder
                is for.
              </li>
              <li>
                Video waitlist emails: until 12 months after animated videos
                launch. If we decide not to make them, we&apos;ll delete the
                list.
              </li>
              <li>Error reports and page timings in Sentry: up to 90 days.</li>
              <li>
                Emails and messages you send us: 2 years after the last message.
              </li>
              <li>
                Your account, saved trips and day notes: until you delete your
                account. If you don&apos;t use your account for 5 years,
                we&apos;ll email you, then delete the account 30 days later.
              </li>
              <li>
                Sign-in sessions: until you sign out, or 60 days after you last
                opened <ProductName /> on that device.
              </li>
              <li>Sign-in codes: deleted once used, or within a day if not.</li>
              <li>
                Scrambled IP addresses used to limit sign-in attempts: up to 2
                days.
              </li>
              {videos && (
                <>
                  <li>
                    Video orders, their trips and videos: until you delete your
                    account. When you update a pack, we delete the old videos
                    once the new ones are ready. If an order is refunded, we
                    delete its trips and videos.
                  </li>
                  <li>
                    Checkouts you didn&apos;t finish: deleted within 2 days.
                  </li>
                  <li>
                    Free video emails, from the waitlist or given to us for a
                    free video: unused ones until the free video expires; used
                    ones until you delete your account.
                  </li>
                  <li>
                    Polar keeps its own records of your payment, as tax law
                    requires.
                  </li>
                </>
              )}
            </List>
          </Section>

          <Section title="Who handles the data">
            <List>
              <li>
                Vercel hosts <ProductName /> and provides the analytics
                {videos
                  ? ', and makes and stores the animated videos in Frankfurt, Germany'
                  : ''}
                .
              </li>
              <li>
                MongoDB stores usage events, feedback, the waitlist and year-end
                reminders.
              </li>
              <li>
                Neon stores accounts, saved trips and day notes, on servers in
                Frankfurt, Germany.
              </li>
              <li>
                Resend sends{' '}
                {videos
                  ? 'sign-in codes, the email that your videos are ready, the year-end reminder email and the video launch email'
                  : 'sign-in codes, the year-end reminder email and the video launch email'}
                , from servers in Ireland.
              </li>
              {videos && (
                <li>
                  Polar sells the animated videos and handles their payments, as
                  described above.
                </li>
              )}
              <li>
                Google handles sign-in if you choose Continue with Google.
              </li>
              <li>
                Sentry receives error reports and page timings, and stores them
                in Germany.
              </li>
              <li>
                Slack receives our notifications about feedback, waitlist
                sign-ups, new accounts and year-end reminders.
              </li>
              <li>
                ImprovMX forwards emails sent to {CONTACT_EMAIL} to our Yahoo
                Mail inbox.
              </li>
            </List>
            <p>
              We don&apos;t share your data with anyone else unless the law
              requires us to.
            </p>
          </Section>

          <Section title="Where your data is stored">
            <p>
              Our servers and databases are in Frankfurt, Germany. Some of the
              companies we use are based in the US: Vercel, MongoDB, Resend,
              Sentry, Slack, ImprovMX and Yahoo, and for accounts, Neon and
              Google{videos ? ', and Polar for video payments' : ''}. Slack
              keeps our notifications in the US, and the others may access your
              data from outside the European Economic Area. These transfers are
              covered by the EU–US Data Privacy Framework or the European
              Commission&apos;s standard contractual clauses, except for
              ImprovMX, which we use on its free plan without such terms. Email
              us and we&apos;ll tell you which one covers each company and send
              you a copy.
            </p>
          </Section>

          <Section title="Storage on your device">
            <p>
              <ProductName /> uses your browser&apos;s local storage for your
              trips, day notes, settings and the random ID, and to remember
              small things such as whether you&apos;ve seen a tip, answered a
              question, set a year-end reminder or turned off usage stats.{' '}
              {withProductName(
                "If you sign in, it also keeps a copy of the calendar it last saved to your account, so it can combine changes from your other devices. Yearly sets cookies only when you sign in, to keep you signed in. Yearly's admin pages have their own sign-in cookie."
              )}
            </p>
          </Section>

          <Section title="Your rights">
            <p>You can ask us to:</p>
            <List>
              <li>tell you what data we hold about you and send you a copy</li>
              <li>correct it</li>
              <li>delete it</li>
              <li>
                stop using it, which is your right to object, or limit how we
                use it, including for usage stats
              </li>
              <li>send it to you in a format you can reuse elsewhere</li>
            </List>
            <p>
              You can also withdraw any consent you gave us, such as for the
              waitlist or the reminder email. Email {email} and we&apos;ll reply
              within one month. We don&apos;t make automated decisions about
              you.
            </p>
            <p>
              If you&apos;re unhappy with how we handle your data, you can
              complain to Romania&apos;s data protection authority, ANSPDCP (
              <a
                href="https://www.dataprotection.ro"
                target="_blank"
                rel="noreferrer"
                className={linkClassName}
              >
                dataprotection.ro
              </a>
              ), or to the authority where you live, such as the ICO in the UK.
            </p>
          </Section>

          <Section title="Deleting your data">
            <List>
              <li>
                To delete your account and the trips and day notes saved to it,
                use <span className="font-medium">Delete account</span> on your{' '}
                <Link href="/account" className={linkClassName}>
                  account page
                </Link>
                . It takes effect right away, and copies in our database
                provider&apos;s backups are gone within 7 days. It also removes
                your account ID from your usage events and feedback. Trips on
                your device stay there until you clear them, and day notes on
                the device you delete from are removed.
                {videos
                  ? ' It also deletes your video orders and videos, so save any you want to keep first. Polar keeps its own record of your payments.'
                  : ''}{' '}
                Deleting your account doesn&apos;t remove your email from the
                video waitlist or the year-end reminder, so remove it from those
                first, as below, or ask us.
              </li>
              <li>
                While you&apos;re signed in, you can remove the email you sign
                in with yourself. Turn off the year-end reminder on your{' '}
                <Link href="/account" className={linkClassName}>
                  account page
                </Link>
                , and leave the video waitlist with{' '}
                <span className="font-medium">Remove me from the list</span> on
                the{' '}
                <Link href="/videos" className={linkClassName}>
                  videos page
                </Link>
                .
              </li>
              <li>
                To delete your trips and settings, clear your browser&apos;s
                data for this site. You can also clear one year at a time with{' '}
                <span className="font-medium">Reset Calendar</span> in the
                app&apos;s settings. To delete a day note, select the day and
                empty its note.
              </li>
              <li>
                To remove your email from the waitlist or the year-end reminder,
                or to ask about or delete anything else we hold, email {email},
                message{' '}
                <a
                  href="https://www.instagram.com/yearly.world"
                  target="_blank"
                  rel="noreferrer"
                  className={linkClassName}
                >
                  @yearly.world
                </a>{' '}
                on Instagram or send a message through the feedback form in{' '}
                <Link href="/create" className={linkClassName}>
                  the app
                </Link>
                . The feedback form includes your random ID, which lets us find
                the events linked to your browser.
              </li>
            </List>
          </Section>

          <Section title="Children">
            <p>
              If you&apos;re under 16, ask a parent or guardian before you give
              us your email address for the waitlist, a reminder or an account.
            </p>
          </Section>

          <Section title="Changes">
            <p>
              If we change how <ProductName /> handles data, we&apos;ll update
              this page and the date at the top.
            </p>
          </Section>

          <Section title="Image credits">
            <p>
              The flag and emoji images come from{' '}
              <a
                href="https://github.com/googlefonts/noto-emoji"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClassName}
              >
                Noto Emoji
              </a>
              , with their colours adjusted, and are used under the{' '}
              <a href="/emoji/LICENSE" className={linkClassName}>
                Apache License 2.0
              </a>
              . We serve them from our own site, so showing them doesn&apos;t
              contact anyone else.
            </p>
          </Section>
        </article>
      </main>
    </>
  )
}
