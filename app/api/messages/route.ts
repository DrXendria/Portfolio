import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { validateMessagePayload } from '@/lib/validation'
import { checkPersistentRateLimit, getClientIp } from '@/lib/rate-limit'
import { notifyNewContactMessage } from '@/lib/telegram'

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers)
  const { allowed, retryAfterSec } = await checkPersistentRateLimit(`msg:${ip}`, 5, 10 * 60 * 1000)
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(retryAfterSec) } }
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const check = validateMessagePayload(body)
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 })
  }

  // Silently accept honeypot hits so bots don't learn they were caught
  if (check.honeypot || !check.data) {
    return NextResponse.json({ ok: true })
  }

  const { error } = await supabaseAdmin
    .from('messages')
    .insert({ ...check.data, read: false })
  if (error) return NextResponse.json({ error: 'Failed to save message' }, { status: 500 })

  // Best-effort instant Telegram notification (never fails the contact form)
  await notifyNewContactMessage(check.data).catch(() => {})

  return NextResponse.json({ ok: true })
}

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const { data, error } = await supabaseAdmin
    .from('messages')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
