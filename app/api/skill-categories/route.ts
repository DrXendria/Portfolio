import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { pickSkillCategoryFields } from '@/lib/validation'

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const { data, error } = await supabaseAdmin
    .from('skill_categories')
    .select('*')
    .order('order_index')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data || [])
}

export async function POST(req: NextRequest) {
  const { response } = await requireAdmin()
  if (response) return response

  const body = await req.json()
  const payload = pickSkillCategoryFields(body, false)
  if (!payload.name) {
    return NextResponse.json({ error: 'Category name is required' }, { status: 400 })
  }

  const { data, error } = await supabaseAdmin
    .from('skill_categories')
    .insert(payload)
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  revalidatePath('/')
  revalidatePath('/skills')
  return NextResponse.json(data)
}
