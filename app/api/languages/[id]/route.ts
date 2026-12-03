import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { isValidUuid, pickLanguageFields, readJsonBody } from '@/lib/validation'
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
  const payload = pickLanguageFields(body)
  if (!payload.name) {
    return NextResponse.json({ error: 'Dil adı zorunlu' }, { status: 400 })
  }

  let { data, error } = await supabaseAdmin
    .from('languages')
    .update(payload)
    .eq('id', params.id)
    .select()
    .single()

  if (error && error.message.includes('timeline_item_id')) {
    const { timeline_item_id: _ignored, ...rest } = payload
    const retry = await supabaseAdmin
      .from('languages')
      .update(rest)
      .eq('id', params.id)
      .select()
      .single()
    data = retry.data
    error = retry.error
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  void logAudit({
    action: 'update',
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

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, response } = await requireAdmin()
  if (response) return response

  if (!isValidUuid(params.id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  }

  const { error } = await supabaseAdmin.from('languages').delete().eq('id', params.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  void logAudit({
    action: 'delete',
    entity: 'language',
    detail: params.id,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  revalidatePath('/')
  revalidatePath('/skills')
  revalidatePath('/terminal')
  return NextResponse.json({ ok: true })
}
