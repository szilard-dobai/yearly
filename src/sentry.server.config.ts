import {
  SENTRY_DSN,
  SERVER_DATA_COLLECTION,
  SERVER_IGNORE_ERRORS,
  scrubBreadcrumb,
  scrubSpan,
  sentryEnvironment,
  serverTracesSampler,
} from '@/lib/sentry'
import * as Sentry from '@sentry/nextjs'

Sentry.init({
  dsn: SENTRY_DSN,
  environment: sentryEnvironment(),
  tracesSampler: serverTracesSampler,
  dataCollection: SERVER_DATA_COLLECTION,
  ignoreErrors: SERVER_IGNORE_ERRORS,
  integrations: [Sentry.captureConsoleIntegration({ levels: ['error'] })],
  beforeBreadcrumb: scrubBreadcrumb,
  beforeSendSpan: scrubSpan,
})
