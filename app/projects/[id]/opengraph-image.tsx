import { getProjectBySlugOrId } from '@/lib/data'
import { OG_SIZE, renderOgCard } from '@/lib/og-card'

export const runtime = 'nodejs'
export const alt = 'Project — Emir Cica'
export const size = OG_SIZE
export const contentType = 'image/png'

export default async function Image({ params }: { params: { id: string } }) {
  const project = await getProjectBySlugOrId(params.id).catch(() => null)

  return renderOgCard({
    eyebrow: 'Selected Project',
    title: project?.title || 'Emir Cica — Projects',
    subtitle: project?.description || undefined,
    tags: project?.tech_stack || [],
    accent: 'cyan',
  })
}
