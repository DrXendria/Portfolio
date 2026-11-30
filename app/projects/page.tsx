import type { Metadata } from 'next'
import { getAllProjects } from '@/lib/data'
import ProjectsClient from './ProjectsClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Projeler',
  description: 'Emir Cica tarafından geliştirilen web uygulamaları ve güvenlik projeleri.',
}

export default async function ProjectsPage() {
  const projects = await getAllProjects()
  return <ProjectsClient projects={projects} />
}
