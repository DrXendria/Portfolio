'use client'
import Navbar from '@/components/sections/Navbar'
import SkillsSection from '@/components/sections/SkillsSection'
import Footer from '@/components/sections/Footer'
import type { Skill, SkillCategory } from '@/lib/supabase'

export default function SkillsClient({
  categories,
  skills,
}: {
  categories: SkillCategory[]
  skills: Skill[]
}) {
  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main className="flex-1">
        <SkillsSection categories={categories} skills={skills} />
      </main>
      <Footer />
    </div>
  )
}
