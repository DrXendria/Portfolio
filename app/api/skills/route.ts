import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { pickSkillFields } from '@/lib/validation'

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const { data, error } = await supabaseAdmin
    .from('skills')
    .select('*')
    .order('order_index')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const { response } = await requireAdmin()
  if (response) return response

  const body = await req.json()
  const payload = pickSkillFields(body)
  if (!payload.name || !payload.category_id) {
    return NextResponse.json({ error: 'Name and category are required' }, { status: 400 })
  }

  const { error, data } = await supabaseAdmin
    .from('skills')
    .insert(payload)
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  revalidatePath('/')
  revalidatePath('/skills')
  return NextResponse.json(data)
}
