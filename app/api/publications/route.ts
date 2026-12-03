import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { pickPublicationFields, readJsonBody } from '@/lib/validation'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const { data, error } = await supabaseAdmin
    .from('publications')
    .select('*')
    .order('order_index')
  if (error) {
    if (error.message.includes('publications')) {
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
  const payload = pickPublicationFields(body)
  if (!payload.title) {
    return NextResponse.json({ error: 'Başlık zorunlu' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('publications')
    .insert(payload)
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  void logAudit({
    action: 'create',
    entity: 'publication',
    detail: payload.title,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  revalidatePath('/', 'layout')
  revalidatePath('/publications')
  revalidatePath('/terminal')
  return NextResponse.json(data)
}
