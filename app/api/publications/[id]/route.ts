import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { isValidUuid, pickPublicationFields, readJsonBody } from '@/lib/validation'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, response } = await requireAdmin()
  if (response) return response

  if (!isValidUuid(params.id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  }

  const body = await readJsonBody(req)
  if (!body) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  const payload = pickPublicationFields(body)
  if (!payload.title) {
    return NextResponse.json({ error: 'Başlık zorunlu' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('publications')
    .update(payload)
    .eq('id', params.id)
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  void logAudit({
    action: 'update',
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

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, response } = await requireAdmin()
  if (response) return response

  if (!isValidUuid(params.id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  }

  const { error } = await supabaseAdmin.from('publications').delete().eq('id', params.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  void logAudit({
    action: 'delete',
    entity: 'publication',
    detail: params.id,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  revalidatePath('/', 'layout')
  revalidatePath('/publications')
  revalidatePath('/terminal')
  return NextResponse.json({ ok: true })
}
