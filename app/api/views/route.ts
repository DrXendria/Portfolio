import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(req: NextRequest) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }

  const type = body?.type === 'blog' ? 'blog_posts' : body?.type === 'project' ? 'projects' : null
  const id = typeof body?.id === 'string' ? body.id.trim() : ''

  if (!type || !UUID_RE.test(id)) {
    return NextResponse.json({ ok: false }, { status: 400 })
  }

  // Deduplicate rapid reloads from the same IP for 30 minutes
  const ip = getClientIp(req.headers)
  const { allowed } = checkRateLimit(`view:${type}:${id}:${ip}`, 1, 30 * 60 * 1000)
  if (!allowed) {
    return NextResponse.json({ ok: true, counted: false })
  }

  const { data, error } = await supabaseAdmin
    .from(type)
    .select('views')
    .eq('id', id)
    .maybeSingle()

  // Gracefully ignore if `views` column hasn't been added to Supabase yet
  if (error || !data || typeof (data as any).views !== 'number') {
    return NextResponse.json({ ok: true, counted: false })
  }

  const nextViews = ((data as any).views || 0) + 1
  const { error: updateErr } = await supabaseAdmin
    .from(type)
    .update({ views: nextViews })
    .eq('id', id)

  if (updateErr) {
    return NextResponse.json({ ok: true, counted: false })
  }

  return NextResponse.json({ ok: true, counted: true, views: nextViews })
}
