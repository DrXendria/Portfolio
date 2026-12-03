import HomeClient from '@/components/HomeClient'
import { getHomeData } from '@/lib/data'

export const revalidate = 60

export default async function Home() {
  const { projects, posts, categories, skills, languages, publications, certificates, config } =
    await getHomeData()
  return (
    <HomeClient
      projects={projects}
      posts={posts}
      categories={categories}
      skills={skills}
      languages={languages}
      publications={publications}
      certificates={certificates}
      config={config}
    />
  )
}
