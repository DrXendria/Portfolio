import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { pickProjectFields, readJsonBody } from '@/lib/validation'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const { data, error } = await supabaseAdmin
    .from('projects')
    .select('*')
    .order('order_index')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const { user, response } = await requireAdmin()
  if (response) return response

  const body = await readJsonBody(req)
  if (!body) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  const payload = pickProjectFields(body)
  if (!payload.title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 })
  }

  let { error, data } = await supabaseAdmin
    .from('projects')
    .insert(payload)
    .select()
    .single()

  // Graceful fallback if `gallery` column isn't added yet in Supabase
  if (error && error.message.includes('gallery')) {
    const { gallery: _ignored, ...rest } = payload
    const retry = await supabaseAdmin.from('projects').insert(rest).select().single()
    error = retry.error
    data = retry.data
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await logAudit({
    action: 'create',
    entity: 'project',
    detail: payload.title,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  revalidatePath('/')
  revalidatePath('/projects')
  revalidatePath('/resume')
  return NextResponse.json(data)
}
