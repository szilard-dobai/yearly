// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { EMAIL_LOGO_URL, emailHtml } from './layout'
import { signInCodeEmail } from './sign-in-code'
import { videoLaunchEmail } from './video-launch'
import { videosReadyEmail } from './videos-ready'
import { yearEndReminderEmail } from './year-end-reminder'

const EMAIL_DIR = join(process.cwd(), 'src/lib/email')

const emails = {
  'sign-in code': signInCodeEmail('ana@example.com', '482913'),
  'year-end reminder': yearEndReminderEmail('ana@example.com', 2026),
  'video launch': videoLaunchEmail('ana@example.com', {
    freeUntil: '31 January 2027',
    unsubscribe: {
      page: 'https://www.yearly.world/unsubscribe?token=abc.def',
      oneClick:
        'https://www.yearly.world/api/waitlist/unsubscribe?token=abc.def',
    },
  }),
  'videos ready': videosReadyEmail('ana@example.com', {
    accountUrl: 'https://www.yearly.world/account',
    updated: false,
    confirmConsent: true,
  }),
  'videos updated': videosReadyEmail('ana@example.com', {
    accountUrl: 'https://www.yearly.world/account',
    updated: true,
    confirmConsent: false,
  }),
}

const sharedHead = emailHtml({ title: '', body: '' }).split('<title>')[0]

describe('email layout', () => {
  it.each(Object.entries(emails))(
    'shows the same logo to everyone in the %s email and no other image',
    (_, email) => {
      const images = [...email.html.matchAll(/<img[^>]*src="([^"]+)"/g)]

      expect(images.map((image) => image[1])).toEqual([EMAIL_LOGO_URL])
      expect(email.html.match(/<img/g)).toHaveLength(1)
    }
  )

  it.each(Object.entries(emails))(
    'builds the %s email on the shared layout',
    (_, email) => {
      expect(email.html.startsWith(sharedHead)).toBe(true)
      expect(email.html).toContain('font-family:Newsreader')
    }
  )

  it('leaves the HTML document to the shared layout in every template', () => {
    const templates = readdirSync(EMAIL_DIR).filter(
      (file) =>
        file.endsWith('.ts') &&
        !file.endsWith('.test.ts') &&
        file !== 'layout.ts'
    )

    for (const file of templates) {
      const source = readFileSync(join(EMAIL_DIR, file), 'utf8')
      expect(source, file).not.toMatch(/<!doctype|<html|<body/i)
    }
  })

  it('serves the logo from public, where sent emails keep loading it', () => {
    const { pathname } = new URL(EMAIL_LOGO_URL)

    expect(existsSync(join(process.cwd(), 'public', pathname))).toBe(true)
  })
})
