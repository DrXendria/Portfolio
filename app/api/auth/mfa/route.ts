import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { createServerSupabase } from '@/lib/supabase-server'
import { isValidUuid, readJsonBody } from '@/lib/validation'
import { getClientIp } from '@/lib/rate-limit'
import { logAudit } from '@/lib/audit'

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const sb = createServerSupabase()
  const { data, error } = await sb.auth.mfa.listFactors()
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const verified = (data?.totp || [])
    .filter((f) => f.status === 'verified')
    .map((f) => ({
      id: f.id,
      friendlyName: f.friendly_name || 'Authenticator',
      createdAt: f.created_at,
    }))

  return NextResponse.json({
    enabled: verified.length > 0,
    factors: verified,
  })
}

export async function POST() {
  const { response } = await requireAdmin()
  if (response) return response

  const sb = createServerSupabase()

  // Remove any leftover unverified TOTP enrollments so re-starting setup works cleanly
  const { data: existing } = await sb.auth.mfa.listFactors()
  for (const f of existing?.totp || []) {
    if ((f.status as string) === 'unverified') {
      await sb.auth.mfa.unenroll({ factorId: f.id }).catch(() => {})
    }
  }

  const { data, error } = await sb.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName: 'CICA Admin',
  })

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || '2FA kurulumu başlatılamadı.' },
      { status: 400 }
    )
  }

  return NextResponse.json({
    factorId: data.id,
    qrCode: data.totp.qr_code,
    secret: data.totp.secret,
    uri: data.totp.uri,
  })
}

export async function PUT(req: NextRequest) {
  const { user, response } = await requireAdmin()
  if (response) return response

  const body = await readJsonBody(req)
  const factorId = typeof body?.factorId === 'string' ? body.factorId.trim() : ''
  const code = typeof body?.code === 'string' ? body.code.replace(/\s+/g, '') : ''

  if (!isValidUuid(factorId) || !/^\d{6}$/.test(code)) {
    return NextResponse.json(
      { error: 'Geçersiz doğrulama kodu. Lütfen 6 haneli sayısal kodu gir.' },
      { status: 400 }
    )
  }

  const sb = createServerSupabase()
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code })
  if (error) {
    return NextResponse.json(
      { error: 'Doğrulama kodu eşleşmedi veya süresi doldu.' },
      { status: 400 }
    )
  }

  void logAudit({
    action: 'mfa_enabled',
    entity: 'auth',
    detail: `2FA (TOTP) etkinleştirildi (${factorId})`,
    actorEmail: user.email,
    ip: getClientIp(req.headers),
  })

  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  const { user, response } = await requireAdmin()
  if (response) return response

  const body = await readJsonBody(req)
  const factorId = typeof body?.factorId === 'string' ? body.factorId.trim() : ''
  if (!isValidUuid(factorId)) {
    return NextResponse.json({ error: 'Geçersiz 2FA kimliği' }, { status: 400 })
  }

  const sb = createServerSupabase()
  const { error } = await sb.auth.mfa.unenroll({ factorId })
  if (error) {
    const needsAal2 = error.message?.toLowerCase().includes('aal2')
    return NextResponse.json(
      {
        error: needsAal2
          ? "2FA'yı kaldırmak için çıkış yapıp 2FA kodunla yeniden giriş yapmalısın."
          : error.message || '2FA kaldırılamadı.',
      },
      { status: 400 }
    )
  }

  void logAudit({
    action: 'mfa_disabled',
    entity: 'auth',
    detail: `2FA (TOTP) devre dışı bırakıldı (${factorId})`,
    actorEmail: user.email,
    ip: getClientIp(req.headers),
  })

  return NextResponse.json({ ok: true })
}
