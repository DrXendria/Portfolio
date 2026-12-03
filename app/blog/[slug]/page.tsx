import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPublishedPostBySlug, getPublishedPosts } from '@/lib/data'
import BlogPostClient from './BlogPostClient'

export const revalidate = 60

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://emircica.vercel.app'

export async function generateMetadata({
  params,
}: {
  params: { slug: string }
}): Promise<Metadata> {
  const post = await getPublishedPostBySlug(params.slug)
  if (!post) return { title: 'Yazı Bulunamadı' }

  return {
    title: post.title,
    description: post.excerpt || undefined,
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.excerpt || undefined,
      publishedTime: post.published_at || undefined,
      images: post.cover_image ? [{ url: post.cover_image }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt || undefined,
      images: post.cover_image ? [post.cover_image] : undefined,
    },
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: { slug: string }
}) {
  const [post, allPosts] = await Promise.all([
    getPublishedPostBySlug(params.slug),
    getPublishedPosts(),
  ])
  if (!post) notFound()

  const postTags = new Set((post.tags || []).map((t) => t.toLowerCase()))
  const relatedPosts = allPosts
    .filter((p) => p.id !== post.id)
    .map((p) => {
      const overlap = (p.tags || []).filter((t) => postTags.has(t.toLowerCase())).length
      return { post: p, overlap }
    })
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 3)
    .map((entry) => entry.post)

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt || undefined,
    datePublished: post.published_at || post.created_at,
    dateModified: post.updated_at || post.published_at || post.created_at,
    image: post.cover_image || `${siteUrl}/blog/${post.slug}/opengraph-image`,
    url: `${siteUrl}/blog/${post.slug}`,
    keywords: post.tags || [],
    author: {
      '@type': 'Person',
      name: 'Emir Cica',
      url: siteUrl,
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <BlogPostClient post={post} relatedPosts={relatedPosts} />
    </>
  )
}
