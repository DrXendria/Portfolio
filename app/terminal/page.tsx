import type { Metadata } from 'next'
import {
  getAllProjects,
  getAllSkillsData,
  getPublishedPosts,
  getSiteConfig,
  getTimelineItems,
} from '@/lib/data'
import { stripHtml } from '@/lib/sanitize'
import TerminalClient from './TerminalClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Terminal',
  description: 'Emir Cica portfolyo verilerine interaktif CLI arayüzü.',
}

export default async function TerminalPage() {
  const [config, projects, posts, skillsData, timeline] = await Promise.all([
    getSiteConfig(),
    getAllProjects(),
    getPublishedPosts(),
    getAllSkillsData(),
    getTimelineItems(),
  ])

  const plainConfig = {
    ...config,
    hero_desc: stripHtml(config.hero_desc),
    hero_desc_en: stripHtml(config.hero_desc_en),
    about_text: stripHtml(config.about_text),
    about_text_en: stripHtml(config.about_text_en),
  }

  return (
    <TerminalClient
      config={plainConfig}
      projects={projects}
      posts={posts}
      categories={skillsData.categories}
      skills={skillsData.skills}
      languages={skillsData.languages}
      timeline={timeline}
    />
  )
}
