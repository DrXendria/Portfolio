import { createServerClient } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()
  const pathname = req.nextUrl.pathname

  if (!pathname.startsWith('/admin') || pathname === '/admin/login') {
    return res
  }

  // Skip Next.js link prefetch requests so hovering sidebar links doesn't spam auth
  if (
    req.headers.get('next-router-prefetch') === '1' ||
    req.headers.get('purpose') === 'prefetch'
  ) {
    return res
  }

  const sb = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get: (name: string) => req.cookies.get(name)?.value,
        set: (name: string, value: string, options: object) => {
          res.cookies.set({ name, value, ...options })
        },
        remove: (name: string, options: object) => {
          res.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  // Local cookie session check here (0 Supabase Auth API hits);
  // Every /api/* admin route performs full cryptographic getUser() verification.
  const {
    data: { session },
  } = await sb.auth.getSession()

  if (!session?.user) {
    return NextResponse.redirect(new URL('/admin/login', req.url))
  }

  const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (allowedEmail && session.user.email?.toLowerCase() !== allowedEmail) {
    return NextResponse.redirect(new URL('/admin/login', req.url))
  }

  return res
}

export const config = {
  matcher: ['/admin/:path*'],
}
