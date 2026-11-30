import { getPublishedPostBySlug } from '@/lib/data'
import { OG_SIZE, renderOgCard } from '@/lib/og-card'

export const runtime = 'nodejs'
export const alt = 'Blog Article — Emir Cica'
export const size = OG_SIZE
export const contentType = 'image/png'

export default async function Image({ params }: { params: { slug: string } }) {
  const post = await getPublishedPostBySlug(params.slug).catch(() => null)

  return renderOgCard({
    eyebrow: 'Blog Article',
    title: post?.title || 'Emir Cica — Blog',
    subtitle: post?.excerpt || undefined,
    tags: (post?.tags || []).map((t) => `#${t}`),
    accent: 'violet',
  })
}
