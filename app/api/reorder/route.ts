import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

const ALLOWED_TABLES = new Set([
  'projects',
  'skill_categories',
  'skills',
  'blog_posts',
  'timeline_items',
  'languages',
  'publications',
])

export async function POST(req: NextRequest) {
  const { user, response } = await requireAdmin()
  if (response) return response

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const table = typeof body?.table === 'string' ? body.table : ''
  const items = Array.isArray(body?.items) ? body.items : null

  if (!ALLOWED_TABLES.has(table) || !items || items.length === 0 || items.length > 500) {
    return NextResponse.json({ error: 'Invalid reorder payload' }, { status: 400 })
  }

  const validItems = items
    .filter(
      (item: any) =>
        item &&
        typeof item.id === 'string' &&
        item.id.trim().length > 0 &&
        Number.isFinite(Number(item.order_index))
    )
    .map((item: any) => ({
      id: item.id.trim(),
      order_index: Math.trunc(Number(item.order_index)),
    }))

  if (validItems.length === 0) {
    return NextResponse.json({ error: 'No valid items' }, { status: 400 })
  }

  const results = await Promise.all(
    validItems.map((item: { id: string; order_index: number }) =>
      supabaseAdmin
        .from(table)
        .update({ order_index: item.order_index })
        .eq('id', item.id)
    )
  )

  const failed = results.find((r) => r.error)
  if (failed?.error) {
    const msg = failed.error.message || 'Reorder failed'
    if (table === 'blog_posts' && msg.includes('order_index')) {
      return NextResponse.json(
        {
          error:
            'blog_posts tablosunda order_index kolonu eksik. Supabase SQL Editor ile eklemelisin.',
        },
        { status: 400 }
      )
    }
    return NextResponse.json({ error: msg }, { status: 500 })
  }

  void logAudit({
    action: 'reorder',
    entity: table,
    detail: `${validItems.length} öğe yeniden sıralandı`,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  revalidatePath('/')
  if (table === 'projects') {
    revalidatePath('/projects')
    revalidatePath('/resume')
  }
  if (table === 'skills' || table === 'skill_categories') {
    revalidatePath('/skills')
    revalidatePath('/resume')
  }
  if (table === 'blog_posts') {
    revalidatePath('/blog')
    revalidatePath('/rss.xml')
  }
  if (table === 'timeline_items') {
    revalidatePath('/about')
    revalidatePath('/resume')
  }
  if (table === 'languages') {
    revalidatePath('/skills')
    revalidatePath('/terminal')
  }
  if (table === 'publications') {
    revalidatePath('/', 'layout')
    revalidatePath('/publications')
    revalidatePath('/terminal')
  }

  return NextResponse.json({ ok: true })
}
