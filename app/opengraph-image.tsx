import { getSiteConfig } from '@/lib/data'
import { stripHtml } from '@/lib/sanitize'
import { OG_SIZE, renderOgCard } from '@/lib/og-card'

export const runtime = 'nodejs'
export const alt = 'Emir Cica — Cybersecurity Researcher & Back-End Developer'
export const size = OG_SIZE
export const contentType = 'image/png'

export default async function Image() {
  const config = await getSiteConfig().catch(() => ({} as Record<string, string>))
  const fullName = `${config.hero_name || 'Emir'} ${config.hero_surname || 'Cica'}`.trim()
  const role =
    config.hero_title_en || config.hero_title || 'Cybersecurity Researcher & Back-End Developer'
  const desc = stripHtml(config.hero_desc) || 'Siber güvenlik ve back-end portfolyosu.'

  return renderOgCard({
    eyebrow: role,
    title: fullName,
    subtitle: desc,
    tags: ['Cybersecurity', 'Back-End', 'Research'],
    accent: 'orange',
  })
}
