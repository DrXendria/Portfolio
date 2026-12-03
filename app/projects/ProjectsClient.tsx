'use client'
import Navbar from '@/components/sections/Navbar'
import ProjectsSection from '@/components/sections/ProjectsSection'
import Footer from '@/components/sections/Footer'
import type { Project } from '@/lib/supabase'

export default function ProjectsClient({ projects }: { projects: Project[] }) {
  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <ProjectsSection projects={projects} enableFilter />
      </main>
      <Footer />
    </div>
  )
}
