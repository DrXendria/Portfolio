import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { validateConfigItems } from '@/lib/validation'

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const { data, error } = await supabaseAdmin.from('site_config').select('*')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const { response } = await requireAdmin()
  if (response) return response

  const body = await req.json()
  const items = validateConfigItems(body)
  if (!items || items.length === 0) {
    return NextResponse.json({ error: 'Invalid config payload' }, { status: 400 })
  }

  const rows = items.map((item) => ({
    key: item.key,
    value: item.value,
    updated_at: new Date().toISOString(),
  }))

  const { error } = await supabaseAdmin
    .from('site_config')
    .upsert(rows, { onConflict: 'key' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  revalidatePath('/')
  revalidatePath('/about')
  revalidatePath('/contact')
  return NextResponse.json({ ok: true })
}
