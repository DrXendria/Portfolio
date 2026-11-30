import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { pickProjectFields } from '@/lib/validation'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { response } = await requireAdmin()
  if (response) return response

  const body = await req.json()
  const payload = pickProjectFields(body)
  if (!payload.title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 })
  }

  const { error, data } = await supabaseAdmin
    .from('projects')
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq('id', params.id)
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  revalidatePath('/')
  revalidatePath('/projects')
  if (data?.slug) revalidatePath(`/projects/${data.slug}`)
  return NextResponse.json(data)
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const { response } = await requireAdmin()
  if (response) return response

  const { error } = await supabaseAdmin.from('projects').delete().eq('id', params.id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  revalidatePath('/')
  revalidatePath('/projects')
  return NextResponse.json({ ok: true })
}
