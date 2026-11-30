import { NextResponse } from 'next/server'
import { createServerSupabase } from '@/lib/supabase-server'

export async function requireAdmin() {
  const sb = createServerSupabase()
  const {
    data: { user },
    error,
  } = await sb.auth.getUser()

  if (error || !user) {
    return {
      user: null,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    }
  }

  const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (allowedEmail && user.email?.toLowerCase() !== allowedEmail) {
    return {
      user: null,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    }
  }

  return { user, response: null }
}
