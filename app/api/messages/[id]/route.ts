import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { isValidUuid, readJsonBody } from '@/lib/validation'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { response } = await requireAdmin()
  if (response) return response

  if (!isValidUuid(params.id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  }

  const body = await readJsonBody(req)
  if (!body || typeof body?.read !== 'boolean') {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
  }

  const { error } = await supabaseAdmin
    .from('messages')
    .update({ read: body.read })
    .eq('id', params.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, response } = await requireAdmin()
  if (response) return response

  if (!isValidUuid(params.id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  }

  const { error } = await supabaseAdmin.from('messages').delete().eq('id', params.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  void logAudit({
    action: 'delete',
    entity: 'message',
    detail: params.id,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  return NextResponse.json({ ok: true })
}
