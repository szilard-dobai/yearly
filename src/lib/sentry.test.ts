import { eventFiltersIntegration, type ErrorEvent } from '@sentry/nextjs'
import { describe, expect, it, vi } from 'vitest'
import {
  CLIENT_DATA_COLLECTION,
  PRODUCTION_TRACES_SAMPLE_RATE,
  SERVER_DATA_COLLECTION,
  SERVER_IGNORE_ERRORS,
  isHealthCheck,
  scrubBreadcrumb,
  scrubSpan,
  sentryEnvironment,
  serverTracesSampler,
  tracesSampleRate,
} from './sentry'

function samplingContext(path: string) {
  return {
    name: 'GET',
    normalizedRequest: { url: `https://www.yearly.world${path}` },
    attributes: { 'http.method': 'GET', 'http.target': path },
    inheritOrSampleWith: vi.fn((rate: number) => rate),
  }
}

function consoleErrorEvent(message: string): ErrorEvent {
  return {
    type: undefined,
    message,
    level: 'error',
    logger: 'console',
    exception: {
      values: [
        {
          value: message,
          mechanism: {
            type: 'auto.core.capture_console',
            handled: true,
            synthetic: true,
          },
        },
      ],
    },
  }
}

function keptByServerFilters(message: string) {
  const filters = eventFiltersIntegration()
  const client = { getOptions: () => ({ ignoreErrors: SERVER_IGNORE_ERRORS }) }
  const event = consoleErrorEvent(message)
  return (
    filters.processEvent?.(
      event,
      {},
      client as unknown as Parameters<
        NonNullable<typeof filters.processEvent>
      >[2]
    ) === event
  )
}

describe('Sentry options', () => {
  it('samples every trace locally and 10% elsewhere', () => {
    expect(tracesSampleRate('development')).toBe(1)
    expect(tracesSampleRate('production')).toBe(PRODUCTION_TRACES_SAMPLE_RATE)
    expect(PRODUCTION_TRACES_SAMPLE_RATE).toBe(0.1)
  })

  it('names the environment after the Vercel deployment', () => {
    expect(sentryEnvironment('production')).toBe('production')
    expect(sentryEnvironment('preview')).toBe('preview')
    expect(sentryEnvironment(undefined)).toBe('development')
  })

  it('reports a production build run off Vercel as development', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_VERCEL_ENV', '')
    vi.stubEnv('VERCEL_ENV', '')

    expect(sentryEnvironment()).toBe('development')
    vi.unstubAllEnvs()
  })

  it('never sends user details, cookies, bodies or query values', () => {
    for (const collection of [SERVER_DATA_COLLECTION, CLIENT_DATA_COLLECTION]) {
      expect(collection).toMatchObject({
        userInfo: false,
        cookies: false,
        httpBodies: [],
        urlQueryParams: false,
      })
    }
  })

  it('keeps server request headers out, since they carry the IP address', () => {
    expect(SERVER_DATA_COLLECTION.httpHeaders).toBe(false)
    expect(CLIENT_DATA_COLLECTION.httpHeaders).toEqual({
      request: true,
      response: false,
    })
  })

  it('recognises health checks by their path, since server spans are named after the method', () => {
    expect(isHealthCheck(samplingContext('/api/health'))).toBe(true)
    expect(isHealthCheck(samplingContext('/api/health?probe=1'))).toBe(true)
    expect(isHealthCheck({ name: 'GET /api/health', attributes: {} })).toBe(
      true
    )
    expect(isHealthCheck(samplingContext('/api/healthy'))).toBe(false)
    expect(isHealthCheck(samplingContext('/api/feedback'))).toBe(false)
    expect(isHealthCheck({ name: 'GET', attributes: {} })).toBe(false)
  })

  it('never traces health checks and samples everything else as before', () => {
    const health = samplingContext('/api/health')
    expect(serverTracesSampler(health)).toBe(0)
    expect(health.inheritOrSampleWith).not.toHaveBeenCalled()

    const sync = samplingContext('/api/calendar')
    expect(serverTracesSampler(sync)).toBe(tracesSampleRate())
    expect(sync.inheritOrSampleWith).toHaveBeenCalledWith(tracesSampleRate())
  })

  it("drops Node's experimental feature warnings, which Vercel's runtime logs on each cold start", () => {
    for (const pid of [7, 8]) {
      expect(
        keptByServerFilters(
          `(node:${pid}) ExperimentalWarning: vm.USE_MAIN_CONTEXT_DEFAULT_LOADER is an experimental feature and might change at any time\n(Use \`node --trace-warnings ...\` to show where the warning was created)`
        )
      ).toBe(false)
    }
  })

  it('keeps every other server console error, Node security and deprecation warnings included', () => {
    for (const message of [
      "(node:8) Warning: SECURITY WARNING: The SSL modes 'prefer', 'require', and 'verify-ca' are treated as aliases for 'verify-full'.",
      '(node:8) [DEP0040] DeprecationWarning: The `punycode` module is deprecated.',
      'Failed to send the year-end reminder: ExperimentalWarning: something',
      'Calendar save failed',
    ]) {
      expect(keptByServerFilters(message)).toBe(true)
    }
  })

  it('drops element labels from click breadcrumbs, which can name trip dates', () => {
    const click = scrubBreadcrumb({
      category: 'ui.click',
      message:
        'div.grid > button[type="button"][aria-label="March 14, visited Japan"]',
    })
    expect(click.message).toBe('div.grid > button[type="button"]')

    const fetch = { category: 'fetch', message: 'GET /api/calendar' }
    expect(scrubBreadcrumb(fetch)).toEqual(fetch)
  })

  it('drops the secret part of Slack webhook URLs from request breadcrumbs', () => {
    const breadcrumb = scrubBreadcrumb({
      category: 'http',
      type: 'http',
      data: {
        url: 'https://hooks.slack.com/services/T0FAKE123/B0FAKE456/fakeWebhookSecret',
        status_code: 500,
      },
    })

    expect(JSON.stringify(breadcrumb)).not.toMatch(/T0FAKE|fakeWebhookSecret/)
    expect(breadcrumb.data).toEqual({
      url: 'https://hooks.slack.com/services/[Filtered]',
      status_code: 500,
    })
  })

  it('drops the secret part of Slack webhook URLs from server request spans', () => {
    const span = scrubSpan({
      name: 'POST https://hooks.slack.com/services/T0FAKE123/B0FAKE456/fakeWebhookSecret',
      attributes: {
        'url.full': {
          value:
            'https://hooks.slack.com/services/T0FAKE123/B0FAKE456/fakeWebhookSecret',
          type: 'string',
        },
        'url.path': '/services/T0FAKE123/B0FAKE456/fakeWebhookSecret',
        'url.domain': 'hooks.slack.com',
        'http.response_status_code': 200,
      },
    })

    expect(JSON.stringify(span)).not.toMatch(/T0FAKE|fakeWebhookSecret/)
    expect(span.name).toBe('POST https://hooks.slack.com/services/[Filtered]')
    expect(span.attributes['url.path']).toBe('/services/[Filtered]')
    expect(span.attributes['url.domain']).toBe('hooks.slack.com')
    expect(span.attributes['http.response_status_code']).toBe(200)
  })

  it('drops element labels from page timings, such as the tapped day', () => {
    const span = scrubSpan({
      name: 'button[aria-label="March 14, visited Japan"]',
      attributes: {
        'browser.web_vital.inp.target':
          'div > button[type="button"][aria-label="March 14, visited Japan"]',
        'browser.web_vital.cls.source.1': {
          value: 'img[alt="Japan"]',
          type: 'string',
        },
        'browser.web_vital.inp.value': 120,
      },
    })

    expect(JSON.stringify(span)).not.toMatch(/Japan|March 14/)
    expect(span.attributes['browser.web_vital.inp.target']).toBe(
      'div > button[type="button"]'
    )
    expect(span.attributes['browser.web_vital.inp.value']).toBe(120)
  })
})
