import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabase } from '@/lib/supabase-server'
import { invalidateTokenCache } from '@/lib/auth'
import { ADMIN_SESSION_COOKIE } from '@/lib/admin-session'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  const sb = createServerSupabase()
  const {
    data: { session },
  } = await sb.auth.getSession()

  if (session?.access_token) {
    invalidateTokenCache(session.access_token)
  }

  await sb.auth.signOut().catch(() => {})

  if (session?.user?.email) {
    void logAudit({
      action: 'logout',
      entity: 'auth',
      detail: 'Admin çıkışı',
      actorEmail: session.user.email,
      ip: getClientIp(req.headers),
    })
  }

  const res = NextResponse.json({ ok: true })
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

  return res
}
