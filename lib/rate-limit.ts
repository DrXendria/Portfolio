import { supabaseAdmin } from '@/lib/supabase-admin'

type Entry = { timestamps: number[] }

const store = new Map<string, Entry>()

export function checkRateLimit(
  key: string,
  limit = 5,
  windowMs = 10 * 60 * 1000
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now()
  const cutoff = now - windowMs

  // Occasional cleanup to prevent unbounded growth
  if (store.size > 500) {
    store.forEach((entry, k) => {
      const fresh = entry.timestamps.filter((t) => t > cutoff)
      if (fresh.length === 0) store.delete(k)
      else entry.timestamps = fresh
    })
  }

  const entry = store.get(key) ?? { timestamps: [] }
  entry.timestamps = entry.timestamps.filter((t) => t > cutoff)

  if (entry.timestamps.length >= limit) {
    const oldest = entry.timestamps[0]
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
    return { allowed: false, retryAfterSec }
  }

  entry.timestamps.push(now)
  store.set(key, entry)
  return { allowed: true, retryAfterSec: 0 }
}

/**
 * Distributed/persistent rate limiter backed by Supabase `rate_limits` table.
 * Gracefully falls back to in-memory `checkRateLimit` if the table is unavailable.
 */
export async function checkPersistentRateLimit(
  key: string,
  limit = 5,
  windowMs = 10 * 60 * 1000
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  try {
    const now = Date.now()
    const { data, error } = await supabaseAdmin
      .from('rate_limits')
      .select('count, reset_at')
      .eq('key', key)
      .maybeSingle()

    if (error) {
      return checkRateLimit(key, limit, windowMs)
    }

    const resetMs = data?.reset_at ? new Date(data.reset_at).getTime() : 0

    if (!data || resetMs <= now) {
      const nextResetIso = new Date(now + windowMs).toISOString()
      const { error: upsertErr } = await supabaseAdmin
        .from('rate_limits')
        .upsert({ key, count: 1, reset_at: nextResetIso }, { onConflict: 'key' })

      if (upsertErr) {
        return checkRateLimit(key, limit, windowMs)
      }

      if (Math.random() < 0.02) {
        void supabaseAdmin
          .from('rate_limits')
          .delete()
          .lt('reset_at', new Date(now).toISOString())
      }

      return { allowed: true, retryAfterSec: 0 }
    }

    if (data.count >= limit) {
      const retryAfterSec = Math.max(1, Math.ceil((resetMs - now) / 1000))
      return { allowed: false, retryAfterSec }
    }

    const { error: updateErr } = await supabaseAdmin
      .from('rate_limits')
      .update({ count: data.count + 1 })
      .eq('key', key)

    if (updateErr) {
      return checkRateLimit(key, limit, windowMs)
    }

    return { allowed: true, retryAfterSec: 0 }
  } catch {
    return checkRateLimit(key, limit, windowMs)
  }
}

export function getClientIp(headers: Headers): string {
  const vercelIp = headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
  if (vercelIp) return vercelIp.slice(0, 64)

  const cfIp = headers.get('cf-connecting-ip')?.trim()
  if (cfIp) return cfIp.slice(0, 64)

  const realIp = headers.get('x-real-ip')?.trim()
  if (realIp) return realIp.slice(0, 64)

  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  if (forwarded) return forwarded.slice(0, 64)

  return 'unknown'
}
