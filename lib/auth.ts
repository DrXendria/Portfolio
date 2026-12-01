import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createServerSupabase } from '@/lib/supabase-server'
import { ADMIN_SESSION_COOKIE, verifyAdminSessionToken } from '@/lib/admin-session'

type CachedUser = {
  id: string
  email?: string
  expiresAt: number
}

const VERIFY_TTL_MS = 60 * 1000 // 60s verification cache per verified access token
const verifiedTokenCache = new Map<string, CachedUser>()
const inflightVerifications = new Map<string, Promise<CachedUser | null>>()

export function invalidateTokenCache(token?: string) {
  if (token) verifiedTokenCache.delete(token)
  else verifiedTokenCache.clear()
}

function cleanupCache(now: number) {
  if (verifiedTokenCache.size <= 100) return
  verifiedTokenCache.forEach((entry, key) => {
    if (entry.expiresAt <= now) verifiedTokenCache.delete(key)
  })
}

async function verifyUserWithDedup(
  accessToken: string,
  sb: ReturnType<typeof createServerSupabase>
): Promise<CachedUser | null> {
  const now = Date.now()
  const cached = verifiedTokenCache.get(accessToken)
  if (cached && cached.expiresAt > now) {
    return cached
  }

  const inflight = inflightVerifications.get(accessToken)
  if (inflight) return inflight

  const promise = sb.auth
    .getUser(accessToken)
    .then(({ data: { user }, error }) => {
      if (error || !user) return null
      const entry: CachedUser = {
        id: user.id,
        email: user.email,
        expiresAt: Date.now() + VERIFY_TTL_MS,
      }
      cleanupCache(Date.now())
      verifiedTokenCache.set(accessToken, entry)
      return entry
    })
    .catch(() => null)
    .finally(() => {
      inflightVerifications.delete(accessToken)
    })

  inflightVerifications.set(accessToken, promise)
  return promise
}

export async function requireAdmin() {
  const rawSess = cookies().get(ADMIN_SESSION_COOKIE)?.value
  const adminSess = await verifyAdminSessionToken(rawSess)
  if (!adminSess) {
    return {
      user: null,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    }
  }

  const sb = createServerSupabase()

  // Read access token locally from HttpOnly cookie
  const {
    data: { session },
  } = await sb.auth.getSession()

  const accessToken = session?.access_token
  if (!accessToken) {
    return {
      user: null,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    }
  }

  // Verify token against Supabase Auth (deduplicated + cached for 60s)
  const user = await verifyUserWithDedup(accessToken, sb)
  if (!user) {
    return {
      user: null,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    }
  }

  if (user.email?.toLowerCase() !== adminSess.email.toLowerCase()) {
    return {
      user: null,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    }
  }

  const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (allowedEmail && user.email?.toLowerCase() !== allowedEmail) {
    return {
      user: null,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    }
  }

  return { user, response: null }
}
