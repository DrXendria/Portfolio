import HomeClient from '@/components/HomeClient'
import { getHomeData } from '@/lib/data'
import { stripHtml } from '@/lib/sanitize'

export const revalidate = 60

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://emircica.vercel.app'

export default async function Home() {
  const { projects, posts, categories, skills, languages, publications, certificates, config } =
    await getHomeData()

  const fullName = `${config.hero_name || 'Emir'} ${config.hero_surname || 'Cica'}`.trim()
  const personJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: fullName,
    jobTitle:
      config.hero_title_en ||
      config.hero_title ||
      'Cybersecurity Researcher & Back-End Developer',
    description: stripHtml(config.hero_desc_en || config.hero_desc) || undefined,
    url: siteUrl,
    image: config.about_image || undefined,
    sameAs: [config.contact_github, config.contact_linkedin].filter(Boolean),
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: 'Pamukkale University',
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd).replace(/</g, '\\u003c'),
        }}
      />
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
    </>
  )
}
