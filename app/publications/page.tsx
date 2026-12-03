import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPublications, getSiteConfig } from '@/lib/data'
import PublicationsClient from './PublicationsClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Yayınlar / Publications',
  description: 'Akademik yayınlar, konferans bildirileri ve araştırmalar.',
}

export default async function PublicationsPage() {
  const [publications, config] = await Promise.all([getPublications(), getSiteConfig()])
  if (publications.length === 0) notFound()
  return <PublicationsClient publications={publications} config={config} />
}
