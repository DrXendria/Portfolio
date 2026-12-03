import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { isValidUuid, pickProjectFields, readJsonBody } from '@/lib/validation'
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
  const payload = pickProjectFields(body)
  if (!payload.title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 })
  }

  let { error, data } = await supabaseAdmin
    .from('projects')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', params.id)
    .select()
    .single()

  if (error && error.message.includes('gallery')) {
    const { gallery: _ignored, ...rest } = payload
    const retry = await supabaseAdmin
      .from('projects')
      .update({ ...rest, updated_at: new Date().toISOString() })
      .eq('id', params.id)
      .select()
      .single()
    error = retry.error
    data = retry.data
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await logAudit({
    action: 'update',
    entity: 'project',
    detail: payload.title,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  revalidatePath('/')
  revalidatePath('/projects')
  revalidatePath('/resume')
  if (data?.slug) revalidatePath(`/projects/${data.slug}`)
  return NextResponse.json(data)
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, response } = await requireAdmin()
  if (response) return response

  if (!isValidUuid(params.id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 })
  }

  const { error } = await supabaseAdmin.from('projects').delete().eq('id', params.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await logAudit({
    action: 'delete',
    entity: 'project',
    detail: params.id,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  revalidatePath('/')
  revalidatePath('/projects')
  revalidatePath('/resume')
  return NextResponse.json({ ok: true })
}
