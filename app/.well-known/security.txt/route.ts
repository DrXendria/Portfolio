import { NextResponse } from 'next/server'
import { getSiteConfig } from '@/lib/data'

export const revalidate = 3600

function stripHeaderLineBreaks(value: string | undefined): string {
  return (value || '').replace(/[\r\n]+/g, '').trim()
}

export async function GET() {
  const config = await getSiteConfig().catch(() => ({} as Record<string, string>))
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://emircica.vercel.app'
  ).replace(/\/$/, '')
  const email = stripHeaderLineBreaks(config.contact_email)
  const pgpKeyUrl = stripHeaderLineBreaks(config.pgp_key_url)
  const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()

  const lines = [
    email && !/\s/.test(email) ? `Contact: mailto:${email}` : `Contact: ${siteUrl}/contact`,
    `Expires: ${expires}`,
    'Preferred-Languages: tr, en',
    `Canonical: ${siteUrl}/.well-known/security.txt`,
  ]

  if (pgpKeyUrl && /^https:\/\//i.test(pgpKeyUrl)) {
    lines.push(`Encryption: ${pgpKeyUrl}`)
  }

  return new NextResponse(lines.join('\n') + '\n', {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
