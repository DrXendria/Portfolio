import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { pickTimelineFields, readJsonBody } from '@/lib/validation'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const { data, error } = await supabaseAdmin
    .from('timeline_items')
    .select('*')
    .order('order_index')
  if (error) {
    if (error.message.includes('timeline_items')) {
      return NextResponse.json({ items: [], missingTable: true })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ items: data || [], missingTable: false })
}

export async function POST(req: NextRequest) {
  const { user, response } = await requireAdmin()
  if (response) return response

  const body = await readJsonBody(req)
  if (!body) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  const payload = pickTimelineFields(body)
  if (!payload.title) {
    return NextResponse.json({ error: 'Başlık zorunlu' }, { status: 400 })
  }

  let { data, error } = await supabaseAdmin
    .from('timeline_items')
    .insert(payload)
    .select()
    .single()

  if (error && error.message.includes('organization_en')) {
    const { organization_en: _ignored, ...rest } = payload
    const retry = await supabaseAdmin
      .from('timeline_items')
      .insert(rest)
      .select()
      .single()
    data = retry.data
    error = retry.error
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await logAudit({
    action: 'create',
    entity: 'timeline',
    detail: payload.title,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  revalidatePath('/')
  revalidatePath('/about')
  revalidatePath('/resume')
  return NextResponse.json(data)
}
