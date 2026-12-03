import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function slugify(text: string) {
  return text
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/Ş/g, 's')
    .replace(/Ğ/g, 'g')
    .replace(/Ö/g, 'o')
    .replace(/Ü/g, 'u')
    .replace(/Ç/g, 'c')
    .toLowerCase()
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export function formatDate(date: string, locale: 'tr' | 'en' = 'tr') {
  if (!date) return ''
  return new Date(date).toLocaleDateString(locale === 'en' ? 'en-US' : 'tr-TR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function estimateReadingTime(html: string | null | undefined): number {
  if (!html) return 1
  const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  const words = text ? text.split(' ').length : 0
  return Math.max(1, Math.ceil(words / 200))
}

const TR_CITY_NAMES: Record<string, string> = {
  Istanbul: 'İstanbul',
  Seoul: 'Seul',
  London: 'Londra',
  Vienna: 'Viyana',
  Rome: 'Roma',
  Athens: 'Atina',
  Moscow: 'Moskova',
  Cairo: 'Kahire',
  Prague: 'Prag',
  Warsaw: 'Varşova',
  Brussels: 'Brüksel',
  Zurich: 'Zürih',
  Geneva: 'Cenevre',
  Lisbon: 'Lizbon',
  Copenhagen: 'Kopenhag',
  Bucharest: 'Bükreş',
  Sofia: 'Sofya',
  Belgrade: 'Belgrad',
  Tehran: 'Tahran',
  Riyadh: 'Riyad',
  Shanghai: 'Şanghay',
  Beijing: 'Pekin',
  Singapore: 'Singapur',
}

export function formatTimezoneLocation(
  tz: string | null | undefined,
  locale: 'tr' | 'en' = 'tr'
): string {
  if (!tz || tz === 'off') return ''
  if (tz === 'UTC') return 'UTC'
  const rawCity = tz.split('/').pop()?.replace(/_/g, ' ').trim() || ''
  if (!rawCity) return ''
  if (locale === 'tr' && TR_CITY_NAMES[rawCity]) {
    return TR_CITY_NAMES[rawCity]
  }
  return rawCity
}

export function isOptimizableImageUrl(src: string | null | undefined): boolean {
  if (!src) return false
  const trimmed = src.trim()
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase()
    return (
      host.endsWith('.supabase.co') ||
      host === 'images.unsplash.com' ||
      host === 'avatars.githubusercontent.com'
    )
  } catch {
    return false
  }
}
