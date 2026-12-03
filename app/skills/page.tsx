import type { Metadata } from 'next'
import { getAllSkillsData } from '@/lib/data'
import SkillsClient from './SkillsClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Yetenekler',
  description: 'Kullandığım programlama dilleri, frameworkler, siber güvenlik araçları ve yabancı diller.',
}

export default async function SkillsPage() {
  const { categories, skills, languages, certificates } = await getAllSkillsData()
  return (
    <SkillsClient
      categories={categories}
      skills={skills}
      languages={languages}
      certificates={certificates}
    />
  )
}
