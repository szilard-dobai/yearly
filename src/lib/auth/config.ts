import type { Database } from '@/lib/db'
import * as schema from '@/lib/db/schema'
import { SIGN_IN_CODE_MINUTES } from '@/lib/email/sign-in-code'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { nextCookies } from 'better-auth/next-js'
import { emailOTP } from 'better-auth/plugins/email-otp'
import { createRateLimitStorage } from './rate-limit'
import { getSignUpMethod, type SignUp } from './slack'

export const SIGN_IN_CODE_RATE_LIMIT = { window: 10 * 60, max: 5 }
export const SIGN_IN_CODE_ATTEMPTS = 3
export const SESSION_DAYS = 60
export const SESSION_CACHE_MINUTES = 5

function getSiteHost() {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? '').host
  } catch {
    return undefined
  }
}

export function getAllowedHosts() {
  const hosts = [
    'yearly.world',
    'www.yearly.world',
    process.env.VERCEL ? undefined : 'localhost:3000',
    getSiteHost(),
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
  ].filter((host): host is string => Boolean(host))
  return [...new Set(hosts)]
}

export function getGoogleCredentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  return clientId && clientSecret ? { clientId, clientSecret } : null
}

interface CreateAuthOptions {
  db: Database
  sendSignInCode: (email: string, code: string) => Promise<void>
  onSignUp?: (signUp: SignUp) => void
  beforeDeleteUser?: (userId: string) => Promise<void>
  onUserDeleted?: (userId: string) => void
  secret?: string
}

export function createAuth({
  db,
  sendSignInCode,
  onSignUp,
  beforeDeleteUser,
  onUserDeleted,
  secret,
}: CreateAuthOptions) {
  const google = getGoogleCredentials()

  return betterAuth({
    appName: 'Yearly',
    secret,
    baseURL: { allowedHosts: getAllowedHosts() },
    onAPIError: { errorURL: '/sign-in' },
    database: drizzleAdapter(db, { provider: 'pg', schema }),
    socialProviders: google
      ? {
          google: {
            ...google,
            prompt: 'select_account',
            mapProfileToUser: () => ({ image: undefined }),
          },
        }
      : undefined,
    session: {
      expiresIn: SESSION_DAYS * 24 * 60 * 60,
      updateAge: 24 * 60 * 60,
      cookieCache: { enabled: true, maxAge: SESSION_CACHE_MINUTES * 60 },
    },
    user: {
      deleteUser: {
        enabled: true,
        beforeDelete: beforeDeleteUser
          ? (user) => beforeDeleteUser(user.id)
          : undefined,
        afterDelete: async (user) => onUserDeleted?.(user.id),
      },
    },
    rateLimit: {
      customStorage: createRateLimitStorage(db),
      customRules: { '/get-session': false },
    },
    databaseHooks: {
      user: {
        create: {
          after: async (_user, context) => {
            onSignUp?.({
              method: getSignUpMethod(context),
              country:
                context?.headers?.get('x-vercel-ip-country') ?? undefined,
            })
          },
        },
      },
      account: {
        create: {
          before: async (account) => ({
            data: {
              ...account,
              accessToken: null,
              refreshToken: null,
              idToken: null,
            },
          }),
        },
        update: {
          before: async (account) => ({
            data: {
              ...account,
              accessToken: null,
              refreshToken: null,
              idToken: null,
            },
          }),
        },
      },
      session: {
        create: {
          before: async (session) => ({
            data: { ...session, ipAddress: null },
          }),
        },
      },
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: SIGN_IN_CODE_MINUTES * 60,
        allowedAttempts: SIGN_IN_CODE_ATTEMPTS,
        storeOTP: 'hashed',
        rateLimit: SIGN_IN_CODE_RATE_LIMIT,
        sendVerificationOTP: ({ email, otp }) => sendSignInCode(email, otp),
      }),
      nextCookies(),
    ],
  })
}

export type Auth = ReturnType<typeof createAuth>
