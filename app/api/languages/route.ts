import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { pickLanguageFields, readJsonBody } from '@/lib/validation'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const { data, error } = await supabaseAdmin
    .from('languages')
    .select('*')
    .order('order_index')
  if (error) {
    if (error.message.includes('languages')) {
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
  const payload = pickLanguageFields(body)
  if (!payload.name) {
    return NextResponse.json({ error: 'Dil adı zorunlu' }, { status: 400 })
  }

  let { data, error } = await supabaseAdmin
    .from('languages')
    .insert(payload)
    .select()
    .single()

  if (error && error.message.includes('timeline_item_id')) {
    const { timeline_item_id: _ignored, ...rest } = payload
    const retry = await supabaseAdmin.from('languages').insert(rest).select().single()
    data = retry.data
    error = retry.error
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  void logAudit({
    action: 'create',
    entity: 'language',
    detail: `${payload.name} (${payload.cefr})`,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  revalidatePath('/')
  revalidatePath('/skills')
  revalidatePath('/terminal')
  return NextResponse.json(data)
}
