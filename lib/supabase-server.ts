import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { toSessionCookieOptions } from '@/lib/admin-session'

export const createServerSupabase = () => {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get: (name: string) => cookieStore.get(name)?.value,
        set: (name: string, value: string, options: object) => {
          try {
            cookieStore.set({
              name,
              value,
              ...toSessionCookieOptions(value, options as Record<string, any>),
            })
          } catch {
            // Read-only inside Server Components
          }
        },
        remove: (name: string, options: object) => {
          try {
            cookieStore.set({
              name,
              value: '',
              ...toSessionCookieOptions('', { ...(options as Record<string, any>), maxAge: 0 }),
            })
          } catch {
            // Read-only inside Server Components
          }
        },
      },
    }
  )
}
