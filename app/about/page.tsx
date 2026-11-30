import type { Metadata } from 'next'
import { getSiteConfig } from '@/lib/data'
import AboutClient from './AboutClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Hakkımda',
  description: 'Emir Cica hakkında — siber güvenlik ve web geliştirme yaklaşımı.',
}

export default async function AboutPage() {
  const config = await getSiteConfig()
  return <AboutClient config={config} />
}
