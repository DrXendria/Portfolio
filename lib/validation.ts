import { slugify } from '@/lib/utils'
import { sanitizeRichHtml } from '@/lib/sanitize'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isSafeUrl(url: string | null | undefined): boolean {
  if (!url) return true
  const trimmed = url.trim()
  if (!trimmed) return true
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//')
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function cleanString(v: unknown, maxLen = 5000): string {
  if (typeof v !== 'string') return ''
  return v.trim().slice(0, maxLen)
}

function cleanOptionalUrl(v: unknown): string {
  const s = cleanString(v, 2000)
  if (!s) return ''
  return isSafeUrl(s) ? s : ''
}

function cleanStringArray(v: unknown, maxItems = 30): string[] {
  if (!Array.isArray(v)) return []
  return v
    .filter((item): item is string => typeof item === 'string')
    .map((s) => s.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, maxItems)
}

export function validateMessagePayload(body: any): {
  ok: boolean
  honeypot?: boolean
  error?: string
  data?: { name: string; email: string; message: string }
} {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid request body' }
  }

  // Honeypot trap for bots
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return { ok: true, honeypot: true }
  }

  const name = cleanString(body.name, 100)
  const email = cleanString(body.email, 254)
  const message = cleanString(body.message, 5000)

  if (name.length < 2) return { ok: false, error: 'Name must be at least 2 characters' }
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'Invalid email address' }
  if (message.length < 5) return { ok: false, error: 'Message must be at least 5 characters' }

  return { ok: true, data: { name, email, message } }
}

export function pickProjectFields(body: any) {
  const title = cleanString(body?.title, 200)
  const rawSlug = cleanString(body?.slug, 200)
  const slug = rawSlug ? slugify(rawSlug) : slugify(title)

  return {
    title,
    title_en: cleanString(body?.title_en, 200),
    slug,
    description: cleanString(body?.description, 1000),
    description_en: cleanString(body?.description_en, 1000),
    long_description: cleanString(body?.long_description, 20000),
    long_description_en: cleanString(body?.long_description_en, 20000),
    tech_stack: cleanStringArray(body?.tech_stack),
    live_url: cleanOptionalUrl(body?.live_url),
    github_url: cleanOptionalUrl(body?.github_url),
    image_url: cleanOptionalUrl(body?.image_url),
    gallery: Array.isArray(body?.gallery)
      ? body.gallery
          .map((u: unknown) => cleanOptionalUrl(u))
          .filter(Boolean)
          .slice(0, 12)
      : undefined,
    featured: Boolean(body?.featured),
    order_index: Number.isFinite(Number(body?.order_index)) ? Math.trunc(Number(body.order_index)) : 0,
  }
}

export function pickBlogFields(body: any) {
  const title = cleanString(body?.title, 250)
  const rawSlug = cleanString(body?.slug, 250)
  const slug = rawSlug ? slugify(rawSlug) : slugify(title)
  const published = Boolean(body?.published)

  const payload: Record<string, unknown> = {
    title,
    title_en: cleanString(body?.title_en, 250),
    slug,
    excerpt: cleanString(body?.excerpt, 1000),
    excerpt_en: cleanString(body?.excerpt_en, 1000),
    content: sanitizeRichHtml(typeof body?.content === 'string' ? body.content : ''),
    content_en: sanitizeRichHtml(typeof body?.content_en === 'string' ? body.content_en : ''),
    tags: cleanStringArray(body?.tags),
    published,
    featured: Boolean(body?.featured),
    cover_image: cleanOptionalUrl(body?.cover_image),
  }

  if (typeof body?.published_at === 'string' && body.published_at.trim()) {
    payload.published_at = body.published_at
  } else if (published) {
    payload.published_at = new Date().toISOString()
  }

  return payload
}

export function pickSkillFields(body: any) {
  const rawLevel = Number(body?.level)
  const level = Number.isFinite(rawLevel) ? Math.min(100, Math.max(0, Math.trunc(rawLevel))) : 80

  return {
    name: cleanString(body?.name, 120),
    name_en: cleanString(body?.name_en, 120),
    category_id: cleanString(body?.category_id, 100),
    level,
    order_index: Number.isFinite(Number(body?.order_index)) ? Math.trunc(Number(body.order_index)) : 0,
    featured: Boolean(body?.featured),
  }
}

export function pickSkillCategoryFields(body: any, partial = false) {
  const out: Record<string, unknown> = {}
  if (!partial || body?.name !== undefined) out.name = cleanString(body?.name, 120)
  if (!partial || body?.name_en !== undefined) out.name_en = cleanString(body?.name_en, 120)
  if (!partial || body?.icon !== undefined) out.icon = cleanString(body?.icon, 32)
  if (!partial || body?.featured !== undefined) out.featured = Boolean(body?.featured)
  if (!partial || body?.order_index !== undefined) {
    out.order_index = Number.isFinite(Number(body?.order_index)) ? Math.trunc(Number(body.order_index)) : 0
  }
  return out
}

const ALLOWED_CONFIG_KEYS = new Set([
  'hero_name',
  'hero_surname',
  'hero_title',
  'hero_title_en',
  'hero_desc',
  'hero_desc_en',
  'hero_location',
  'hero_location_en',
  'hero_timezone',
  'about_text',
  'about_text_en',
  'about_image',
  'stat_projects',
  'stat_years',
  'stat_clients',
  'contact_desc',
  'contact_desc_en',
  'contact_email',
  'contact_linkedin',
  'contact_github',
  'pgp_fingerprint',
  'pgp_key_url',
  'cv_url',
])

const URL_CONFIG_KEYS = new Set([
  'about_image',
  'contact_linkedin',
  'contact_github',
  'pgp_key_url',
  'cv_url',
])

export function validateConfigItems(body: unknown): { key: string; value: string }[] | null {
  if (!Array.isArray(body)) return null
  const result: { key: string; value: string }[] = []

  for (const item of body) {
    if (!item || typeof item !== 'object') continue
    const key = typeof (item as any).key === 'string' ? (item as any).key.trim() : ''
    if (!ALLOWED_CONFIG_KEYS.has(key)) continue
    let value = typeof (item as any).value === 'string' ? (item as any).value.slice(0, 20000) : ''
    if (URL_CONFIG_KEYS.has(key)) {
      value = cleanOptionalUrl(value)
    }
    result.push({ key, value })
  }

  return result
}

const TIMELINE_TYPES = new Set(['education', 'experience', 'certificate', 'award'])

export function pickTimelineFields(body: any) {
  const rawType = typeof body?.type === 'string' ? body.type.trim() : 'education'
  return {
    type: TIMELINE_TYPES.has(rawType) ? rawType : 'education',
    title: cleanString(body?.title, 200),
    title_en: cleanString(body?.title_en, 200),
    organization: cleanString(body?.organization, 200),
    organization_en: cleanString(body?.organization_en, 200),
    period: cleanString(body?.period, 100),
    description: cleanString(body?.description, 2000),
    description_en: cleanString(body?.description_en, 2000),
    url: cleanOptionalUrl(body?.url),
    order_index: Number.isFinite(Number(body?.order_index))
      ? Math.trunc(Number(body.order_index))
      : 0,
  }
}
