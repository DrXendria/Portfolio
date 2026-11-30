import type { Metadata } from 'next'
import { getSiteConfig } from '@/lib/data'
import ContactClient from './ContactClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'İletişim',
  description: 'Emir Cica ile iletişime geç — projeler, iş birlikleri ve danışmanlık.',
}

export default async function ContactPage() {
  const config = await getSiteConfig()
  return <ContactClient config={config} />
}
