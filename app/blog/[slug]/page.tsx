import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPublishedPostBySlug } from '@/lib/data'
import BlogPostClient from './BlogPostClient'

export const revalidate = 60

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
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: { slug: string }
}) {
  const post = await getPublishedPostBySlug(params.slug)
  if (!post) notFound()
  return <BlogPostClient post={post} />
}
