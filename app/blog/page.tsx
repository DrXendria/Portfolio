import type { Metadata } from 'next'
import { getPublishedPosts } from '@/lib/data'
import BlogClient from './BlogClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Blog',
  description: 'Siber güvenlik notları, teknik yazılar ve web geliştirme deneyimleri.',
}

export default async function BlogPage() {
  const posts = await getPublishedPosts()
  return <BlogClient posts={posts} />
}
