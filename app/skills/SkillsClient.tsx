'use client'
import Navbar from '@/components/sections/Navbar'
import SkillsSection from '@/components/sections/SkillsSection'
import LanguagesSection from '@/components/sections/LanguagesSection'
import Footer from '@/components/sections/Footer'
import type { Skill, SkillCategory, SpokenLanguage, TimelineItem } from '@/lib/supabase'

export default function SkillsClient({
  categories,
  skills,
  languages,
  certificates,
}: {
  categories: SkillCategory[]
  skills: Skill[]
  languages: SpokenLanguage[]
  certificates: TimelineItem[]
}) {
  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <SkillsSection
          categories={categories}
          skills={skills}
          certificates={certificates}
          enableSearch
        />
        <LanguagesSection languages={languages} certificates={certificates} />
      </main>
      <Footer />
    </div>
  )
}
