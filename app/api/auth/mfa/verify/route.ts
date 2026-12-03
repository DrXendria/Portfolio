import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabase } from '@/lib/supabase-server'
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  getAdminSessionCookieOptions,
} from '@/lib/admin-session'
import { isValidUuid, readJsonBody } from '@/lib/validation'
import { checkPersistentRateLimit, getClientIp } from '@/lib/rate-limit'
import { logAudit } from '@/lib/audit'

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers)

  const { allowed, retryAfterSec } = await checkPersistentRateLimit(
    `admin-mfa:${ip}`,
    5,
    15 * 60 * 1000
  )
  if (!allowed) {
    void logAudit({
      action: 'mfa_blocked',
      entity: 'auth',
      detail: '2FA rate limit exceeded',
      ip,
    })
    return NextResponse.json(
      { error: `Çok fazla başarısız deneme. ${retryAfterSec} saniye sonra tekrar dene.` },
      { status: 429, headers: { 'Retry-After': String(retryAfterSec) } }
    )
  }

  const body = await readJsonBody(req)
  const factorId = typeof body?.factorId === 'string' ? body.factorId.trim() : ''
  const challengeId = typeof body?.challengeId === 'string' ? body.challengeId.trim() : ''
  const code = typeof body?.code === 'string' ? body.code.replace(/\s+/g, '') : ''

  if (!isValidUuid(factorId) || !isValidUuid(challengeId) || !/^\d{6}$/.test(code)) {
    return NextResponse.json(
      { error: 'Lütfen geçerli bir 6 haneli doğrulama kodu gir.' },
      { status: 400 }
    )
  }

  const sb = createServerSupabase()
  const {
    data: { user },
    error: userErr,
  } = await sb.auth.getUser()

  if (userErr || !user) {
    return NextResponse.json(
      { error: 'Oturum süresi doldu. Lütfen yeniden giriş yap.' },
      { status: 401 }
    )
  }

  const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (allowedEmail && user.email?.toLowerCase() !== allowedEmail) {
    await sb.auth.signOut().catch(() => {})
    return NextResponse.json({ error: 'Erişim reddedildi.' }, { status: 403 })
  }

  const { error: verifyErr } = await sb.auth.mfa.verify({
    factorId,
    challengeId,
    code,
  })

  if (verifyErr) {
    void logAudit({
      action: 'mfa_failed',
      entity: 'auth',
      detail: 'Hatalı 2FA kodu',
      actorEmail: user.email,
      ip,
    })
    return NextResponse.json(
      { error: 'Doğrulama kodu geçersiz veya süresi doldu.' },
      { status: 401 }
    )
  }

  const token = await createAdminSessionToken(user.email || '')
  if (!token) {
    return NextResponse.json(
      { error: 'Oturum anahtarı oluşturulamadı (sunucu yapılandırma hatası).' },
      { status: 500 }
    )
  }

  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_SESSION_COOKIE, token, getAdminSessionCookieOptions())

  void logAudit({
    action: 'login_mfa',
    entity: 'auth',
    detail: '2FA ile admin girişi',
    actorEmail: user.email,
    ip,
  })

  return res
}
