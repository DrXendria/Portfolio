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

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return headers.get('x-real-ip')?.trim() || 'unknown'
}
