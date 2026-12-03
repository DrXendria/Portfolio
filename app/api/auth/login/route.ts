import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabase } from '@/lib/supabase-server'
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  getAdminSessionCookieOptions,
} from '@/lib/admin-session'
import { checkPersistentRateLimit, getClientIp } from '@/lib/rate-limit'
import { logAudit } from '@/lib/audit'

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers)

  const { allowed, retryAfterSec } = await checkPersistentRateLimit(
    `admin-login:${ip}`,
    5,
    15 * 60 * 1000
  )
  if (!allowed) {
    void logAudit({
      action: 'login_blocked',
      entity: 'auth',
      detail: 'Rate limit exceeded',
      ip,
    })
    return NextResponse.json(
      { error: `Çok fazla başarısız deneme. ${retryAfterSec} saniye sonra tekrar dene.` },
      { status: 429, headers: { 'Retry-After': String(retryAfterSec) } }
    )
  }

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 })
  }

  const email = typeof body?.email === 'string' ? body.email.trim().slice(0, 200) : ''
  const password = typeof body?.password === 'string' ? body.password.slice(0, 200) : ''

  if (!email || !password) {
    return NextResponse.json({ error: 'E-posta ve şifre zorunlu' }, { status: 400 })
  }

  const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (allowedEmail && email.toLowerCase() !== allowedEmail) {
    void logAudit({
      action: 'login_failed',
      entity: 'auth',
      detail: `Yetkisiz e-posta denemesi: ${email}`,
      ip,
    })
    return NextResponse.json({ error: 'E-posta veya şifre hatalı.' }, { status: 401 })
  }

  const sb = createServerSupabase()
  const { data, error } = await sb.auth.signInWithPassword({ email, password })

  if (error || !data.user) {
    void logAudit({
      action: 'login_failed',
      entity: 'auth',
      detail: `${email}: ${error?.message || 'Giriş başarısız'}`,
      ip,
    })
    const isRate = error?.message?.toLowerCase().includes('rate limit')
    return NextResponse.json(
      {
        error: isRate
          ? 'Çok fazla istek yapıldı, 1-2 dakika bekleyip tekrar dene.'
          : 'E-posta veya şifre hatalı.',
      },
      { status: isRate ? 429 : 401 }
    )
  }

  if (allowedEmail && data.user.email?.toLowerCase() !== allowedEmail) {
    await sb.auth.signOut().catch(() => {})
    return NextResponse.json({ error: 'Erişim reddedildi.' }, { status: 403 })
  }

  // If verified TOTP 2FA factor exists, issue challenge before minting admin session cookie
  const { data: factorsData } = await sb.auth.mfa.listFactors()
  const verifiedTotp = (factorsData?.totp || []).filter((f) => f.status === 'verified')

  if (verifiedTotp.length > 0) {
    const primaryFactor = verifiedTotp[0]
    const { data: challengeData, error: challengeErr } = await sb.auth.mfa.challenge({
      factorId: primaryFactor.id,
    })
    if (challengeErr || !challengeData) {
      return NextResponse.json(
        { error: '2FA doğrulaması başlatılamadı. Lütfen tekrar dene.' },
        { status: 500 }
      )
    }
    return NextResponse.json({
      ok: true,
      mfaRequired: true,
      factorId: primaryFactor.id,
      challengeId: challengeData.id,
    })
  }

  const token = await createAdminSessionToken(data.user.email || email)
  if (!token) {
    return NextResponse.json(
      { error: 'Oturum anahtarı oluşturulamadı (sunucu yapılandırma hatası).' },
      { status: 500 }
    )
  }

  const res = NextResponse.json({ ok: true, mfaRequired: false })
  res.cookies.set(ADMIN_SESSION_COOKIE, token, getAdminSessionCookieOptions())

  void logAudit({
    action: 'login',
    entity: 'auth',
    detail: 'Admin girişi',
    actorEmail: data.user.email || email,
    ip,
  })

  return res
}
