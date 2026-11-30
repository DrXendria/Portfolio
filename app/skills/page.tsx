import type { Metadata } from 'next'
import { getAllSkillsData } from '@/lib/data'
import SkillsClient from './SkillsClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Yetenekler',
  description: 'Kullandığım programlama dilleri, frameworkler ve siber güvenlik araçları.',
}

export default async function SkillsPage() {
  const { categories, skills } = await getAllSkillsData()
  return <SkillsClient categories={categories} skills={skills} />
}
