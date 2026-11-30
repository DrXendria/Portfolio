import type { Metadata } from 'next'
import { getSiteConfig, getTimelineItems } from '@/lib/data'
import AboutClient from './AboutClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Hakkımda',
  description: 'Emir Cica hakkında — eğitim, deneyim, sertifikalar ve mühendislik yaklaşımı.',
}

export default async function AboutPage() {
  const [config, timeline] = await Promise.all([getSiteConfig(), getTimelineItems()])
  return <AboutClient config={config} timeline={timeline} />
}
