import type { Metadata } from 'next'
import {
  getAllProjects,
  getAllSkillsData,
  getSiteConfig,
  getTimelineItems,
} from '@/lib/data'
import { stripHtml } from '@/lib/sanitize'
import ResumeClient from './ResumeClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Özgeçmiş / Resume',
  description: 'Emir Cica — canlı, yazdırılabilir özgeçmiş (CV).',
}

export default async function ResumePage() {
  const [config, projects, skillsData, timeline] = await Promise.all([
    getSiteConfig(),
    getAllProjects(),
    getAllSkillsData(),
    getTimelineItems(),
  ])

  const cleanConfig = {
    ...config,
    about_text: stripHtml(config.about_text),
    about_text_en: stripHtml(config.about_text_en),
  }

  return (
    <ResumeClient
      config={cleanConfig}
      projects={projects}
      categories={skillsData.categories}
      skills={skillsData.skills}
      timeline={timeline}
    />
  )
}
