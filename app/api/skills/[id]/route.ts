import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { isValidUuid, pickSkillFields, readJsonBody } from '@/lib/validation'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

const CERT_COLS = ['cert_name', 'cert_score', 'cert_url', 'cert_status', 'timeline_item_id']

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, response } = await requireAdmin()
  if (response) return response

  if (!isValidUuid(params.id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  }

  const body = await readJsonBody(req)
  if (!body) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  const payload = pickSkillFields(body)
  if (!payload.name) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 })
  }

  let { error, data } = await supabaseAdmin
    .from('skills')
    .update(payload)
    .eq('id', params.id)
    .select()
    .single()

  // Graceful fallback if cert columns haven't been added to Supabase yet
  if (error && CERT_COLS.some((c) => error!.message.includes(c))) {
    const {
      cert_name: _cn,
      cert_score: _cs,
      cert_url: _cu,
      cert_status: _cst,
      timeline_item_id: _tid,
      ...basePayload
    } = payload
    const retry = await supabaseAdmin
      .from('skills')
      .update(basePayload)
      .eq('id', params.id)
      .select()
      .single()
    error = retry.error
    data = retry.data
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  void logAudit({
    action: 'update',
    entity: 'skill',
    detail: payload.name,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  revalidatePath('/')
  revalidatePath('/skills')
  revalidatePath('/terminal')
  return NextResponse.json(data)
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, response } = await requireAdmin()
  if (response) return response

  if (!isValidUuid(params.id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  }

  const { error } = await supabaseAdmin.from('skills').delete().eq('id', params.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  void logAudit({
    action: 'delete',
    entity: 'skill',
    detail: params.id,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  revalidatePath('/')
  revalidatePath('/skills')
  revalidatePath('/terminal')
  return NextResponse.json({ ok: true })
}
