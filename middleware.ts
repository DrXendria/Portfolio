import { NextRequest, NextResponse } from 'next/server'
import {
  ADMIN_SESSION_COOKIE,
  getAdminSessionCookieOptions,
  refreshAdminSessionToken,
  verifyAdminSessionToken,
} from '@/lib/admin-session'

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

function clearAuthCookies(req: NextRequest, res: NextResponse) {
  res.cookies.set(ADMIN_SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })

  for (const cookie of req.cookies.getAll()) {
    if (cookie.name.startsWith('sb-')) {
      res.cookies.set(cookie.name, '', {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 0,
      })
    }
  }
}

export async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname

  // 1. CSRF Origin / Sec-Fetch-Site protection on state-changing API requests
  if (pathname.startsWith('/api/')) {
    if (STATE_CHANGING_METHODS.has(req.method)) {
      const origin = req.headers.get('origin')
      if (origin && origin !== req.nextUrl.origin) {
        return NextResponse.json({ error: 'Forbidden origin' }, { status: 403 })
      }
      const fetchSite = req.headers.get('sec-fetch-site')
      if (fetchSite === 'cross-site') {
        return NextResponse.json({ error: 'Cross-site request blocked' }, { status: 403 })
      }
    }
    return NextResponse.next()
  }

  // 2. Skip public / non-admin and /admin/login routes
  if (!pathname.startsWith('/admin') || pathname === '/admin/login') {
    return NextResponse.next()
  }

  // Skip Next.js link prefetch requests so hovering sidebar links doesn't refresh/spam auth
  if (
    req.headers.get('next-router-prefetch') === '1' ||
    req.headers.get('purpose') === 'prefetch'
  ) {
    return NextResponse.next()
  }

  // 3. Cryptographically verify HMAC-signed HttpOnly session cookie (idle + absolute timeout)
  const rawSess = req.cookies.get(ADMIN_SESSION_COOKIE)?.value
  const session = await verifyAdminSessionToken(rawSess)

  if (!session) {
    const loginUrl = new URL(
      `/admin/login${rawSess ? '?reason=expired' : ''}`,
      req.url
    )
    const redirectRes = NextResponse.redirect(loginUrl)
    clearAuthCookies(req, redirectRes)
    return redirectRes
  }

  const res = NextResponse.next()
  res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private')

  // Sliding idle refresh at most once per minute
  if (Date.now() - session.lastActive > 60_000) {
    const refreshed = await refreshAdminSessionToken(session)
    if (refreshed) {
      res.cookies.set(ADMIN_SESSION_COOKIE, refreshed, getAdminSessionCookieOptions())
    }
  }

  return res
}

export const config = {
  matcher: ['/admin/:path*', '/api/:path*'],
}
