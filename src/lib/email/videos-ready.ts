import { escapeHtml } from './html'
import { emailButton, emailHeading, emailHtml } from './layout'
import type { Email } from './send'

const CONSENT_LINE =
  "You asked us to make your videos right away, so your 14-day right to cancel has ended. If something isn't right, reply to this email and we'll fix it or refund you."
const HELP_LINE = "If something doesn't look right, reply to this email."

export function videosReadyEmail(
  to: string,
  {
    accountUrl,
    updated,
    confirmConsent,
  }: { accountUrl: string; updated: boolean; confirmConsent: boolean }
): Email {
  const subject = updated
    ? 'Your updated Yearly videos are ready'
    : 'Your Yearly videos are ready'
  const heading = updated ? 'Your videos are updated' : 'Your videos are ready'
  const lead = updated
    ? 'They now include your latest trips.'
    : 'Watch them and save them from your account.'
  const button = 'Watch your videos'
  const keep =
    'They stay on your account, so you can save them again whenever you like.'
  const closing = confirmConsent ? CONSENT_LINE : HELP_LINE
  return {
    to,
    subject,
    text: [
      heading,
      '',
      lead,
      '',
      `${button}:`,
      accountUrl,
      '',
      keep,
      '',
      closing,
    ].join('\n'),
    html: emailHtml({
      title: subject,
      preview: lead,
      body: `${emailHeading(heading)}
                <p style="margin:0 0 24px;font-size:16px;line-height:1.5;">${escapeHtml(lead)}</p>
                ${emailButton(accountUrl, button)}
                <p class="muted" style="margin:0 0 24px;font-size:14px;line-height:1.5;color:#52525b;">${escapeHtml(keep)}</p>
                <p class="muted rule" style="margin:0;padding-top:16px;border-top:1px solid #e4e4e7;font-size:13px;line-height:1.5;color:#71717a;">${escapeHtml(closing)}</p>`,
    }),
  }
}
