'use client'
import Navbar from '@/components/sections/Navbar'
import HeroSection from '@/components/sections/HeroSection'
import AboutSection from '@/components/sections/AboutSection'
import ProjectsSection from '@/components/sections/ProjectsSection'
import BlogSection from '@/components/sections/BlogSection'
import SkillsSection from '@/components/sections/SkillsSection'
import ContactSection from '@/components/sections/ContactSection'
import Footer from '@/components/sections/Footer'
import type { BlogPost, Project, SiteConfig, Skill, SkillCategory } from '@/lib/supabase'

type Props = {
  projects: Project[]
  posts: BlogPost[]
  categories: SkillCategory[]
  skills: Skill[]
  config: SiteConfig
}

export default function HomeClient({ projects, posts, categories, skills, config }: Props) {
  const fullName = `${config.hero_name || 'Emir'} ${config.hero_surname || 'Cica'}`.trim()

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main className="flex-1">
        <HeroSection config={config} />
        <AboutSection config={config} showAllLink />
        <ProjectsSection projects={projects} showAllLink />
        <BlogSection posts={posts} showAllLink />
        <SkillsSection categories={categories} skills={skills} showAllLink />
        <ContactSection config={config} />
      </main>
      <Footer name={fullName} />
    </div>
  )
}
