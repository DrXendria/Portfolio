import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { readJsonBody, validateConfigItems } from '@/lib/validation'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const { data, error } = await supabaseAdmin
    .from('site_config')
    .select('*')
    .neq('key', 'page_views')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const { user, response } = await requireAdmin()
  if (response) return response

  const body = await readJsonBody(req)
  if (!body) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  const items = validateConfigItems(body)
  if (!items || items.length === 0) {
    return NextResponse.json({ error: 'Invalid config payload' }, { status: 400 })
  }

  const rows = items.map((item) => ({
    key: item.key,
    value: item.value,
    updated_at: new Date().toISOString(),
  }))

  const { error } = await supabaseAdmin
    .from('site_config')
    .upsert(rows, { onConflict: 'key' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await logAudit({
    action: 'update',
    entity: 'site_config',
    detail: items.map((i) => i.key).join(', '),
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  revalidatePath('/')
  revalidatePath('/about')
  revalidatePath('/contact')
  revalidatePath('/resume')
  return NextResponse.json({ ok: true })
}
