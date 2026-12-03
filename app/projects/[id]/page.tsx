import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getProjectBySlugOrId } from '@/lib/data'
import ProjectDetailClient from './ProjectDetailClient'

export const revalidate = 60

export async function generateMetadata({
  params,
}: {
  params: { id: string }
}): Promise<Metadata> {
  const project = await getProjectBySlugOrId(params.id)
  if (!project) return { title: 'Proje Bulunamadı' }

  return {
    title: project.title,
    description: project.description || project.long_description?.slice(0, 160),
    openGraph: {
      title: project.title,
      description: project.description || undefined,
      images: project.image_url ? [{ url: project.image_url }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: project.title,
      description: project.description || undefined,
      images: project.image_url ? [project.image_url] : undefined,
    },
  }
}

export default async function ProjectDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const project = await getProjectBySlugOrId(params.id)
  if (!project) notFound()
  return <ProjectDetailClient project={project} />
}
