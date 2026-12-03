'use client'
import Navbar from '@/components/sections/Navbar'
import ProjectsSection from '@/components/sections/ProjectsSection'
import GithubSection from '@/components/sections/GithubSection'
import Footer from '@/components/sections/Footer'
import type { Project } from '@/lib/supabase'
import type { GithubRepo } from '@/lib/github'

export default function ProjectsClient({
  projects,
  githubUsername,
  githubRepos,
}: {
  projects: Project[]
  githubUsername: string | null
  githubRepos: GithubRepo[]
}) {
  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <ProjectsSection projects={projects} enableFilter />
        <GithubSection username={githubUsername} repos={githubRepos} />
      </main>
      <Footer />
    </div>
  )
}
