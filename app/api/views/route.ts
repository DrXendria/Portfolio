import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const ALLOWED_PAGES = new Set([
  '/',
  '/about',
  '/projects',
  '/blog',
  '/publications',
  '/skills',
  '/contact',
  '/terminal',
  '/resume',
])

function parsePageViews(raw: unknown): Record<string, number> {
  if (typeof raw !== 'string' || !raw.trim()) return {}
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return {}
    const out: Record<string, number> = {}
    for (const [k, v] of Object.entries(parsed)) {
      if (ALLOWED_PAGES.has(k) && Number.isFinite(Number(v))) {
        out[k] = Math.max(0, Math.trunc(Number(v)))
      }
    }
    return out
  } catch {
    return {}
  }
}

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const { data } = await supabaseAdmin
    .from('site_config')
    .select('value')
    .eq('key', 'page_views')
    .maybeSingle()

  return NextResponse.json({
    pageViews: parsePageViews(data?.value),
  })
}

export async function POST(req: NextRequest) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }

  const ip = getClientIp(req.headers)

  // 1. Page-level tracking (stored privately in site_config under key "page_views")
  if (body?.type === 'page') {
    const path = typeof body?.path === 'string' ? body.path.trim() : ''
    if (!ALLOWED_PAGES.has(path)) {
      return NextResponse.json({ ok: false }, { status: 400 })
    }

    const { allowed } = checkRateLimit(`view:page:${path}:${ip}`, 1, 30 * 60 * 1000)
    if (!allowed) {
      return NextResponse.json({ ok: true })
    }

    const { data } = await supabaseAdmin
      .from('site_config')
      .select('value')
      .eq('key', 'page_views')
      .maybeSingle()

    const current = parsePageViews(data?.value)
    current[path] = (current[path] || 0) + 1

    await supabaseAdmin.from('site_config').upsert(
      {
        key: 'page_views',
        value: JSON.stringify(current),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    )

    return NextResponse.json({ ok: true })
  }

  // 2. Project & Blog detail tracking
  const type = body?.type === 'blog' ? 'blog_posts' : body?.type === 'project' ? 'projects' : null
  const id = typeof body?.id === 'string' ? body.id.trim() : ''

  if (!type || !UUID_RE.test(id)) {
    return NextResponse.json({ ok: false }, { status: 400 })
  }

  // Deduplicate rapid reloads from the same IP for 30 minutes
  const { allowed } = checkRateLimit(`view:${type}:${id}:${ip}`, 1, 30 * 60 * 1000)
  if (!allowed) {
    return NextResponse.json({ ok: true })
  }

  const { data, error } = await supabaseAdmin
    .from(type)
    .select('views')
    .eq('id', id)
    .maybeSingle()

  // Gracefully ignore if `views` column hasn't been added to Supabase yet
  if (error || !data || typeof (data as any).views !== 'number') {
    return NextResponse.json({ ok: true })
  }

  const nextViews = ((data as any).views || 0) + 1
  await supabaseAdmin.from(type).update({ views: nextViews }).eq('id', id)

  // Never leak private view counts back to public clients
  return NextResponse.json({ ok: true })
}
