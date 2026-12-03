import type { MetadataRoute } from 'next'
import { getAllProjects, getPublications, getPublishedPosts } from '@/lib/data'

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://emircica.vercel.app'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths = ['', '/about', '/projects', '/blog', '/skills', '/resume', '/contact']

  try {
    const [projects, posts, publications] = await Promise.all([
      getAllProjects(),
      getPublishedPosts(),
      getPublications(),
    ])

    if (publications.length > 0) {
      staticPaths.splice(4, 0, '/publications')
    }

    const staticRoutes = staticPaths.map((route) => ({
      url: `${siteUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: route === '' ? 1 : 0.8,
    }))

    const projectRoutes = projects.map((p) => ({
      url: `${siteUrl}/projects/${p.slug || p.id}`,
      lastModified: p.updated_at ? new Date(p.updated_at) : new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }))

    const blogRoutes = posts.map((p) => ({
      url: `${siteUrl}/blog/${p.slug}`,
      lastModified: p.updated_at
        ? new Date(p.updated_at)
        : p.published_at
          ? new Date(p.published_at)
          : new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }))

    return [...staticRoutes, ...projectRoutes, ...blogRoutes]
  } catch {
    return staticPaths.map((route) => ({
      url: `${siteUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: route === '' ? 1 : 0.8,
    }))
  }
}
