import type { Metadata } from 'next'
import { getAllProjects, getSiteConfig } from '@/lib/data'
import { getGithubRepos } from '@/lib/github'
import ProjectsClient from './ProjectsClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Projeler',
  description: 'Emir Cica tarafından geliştirilen web uygulamaları ve güvenlik projeleri.',
}

export default async function ProjectsPage() {
  const [projects, config] = await Promise.all([getAllProjects(), getSiteConfig()])
  const { username, repos } = await getGithubRepos(config.contact_github, 6)
  return <ProjectsClient projects={projects} githubUsername={username} githubRepos={repos} />
}
