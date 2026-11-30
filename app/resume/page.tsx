import type { Metadata } from 'next'
import { getSiteConfig } from '@/lib/data'
import ResumeClient from './ResumeClient'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'Özgeçmiş / Resume',
  description: 'Emir Cica — Özgeçmiş (CV).',
}

export default async function ResumePage() {
  const config = await getSiteConfig()
  return <ResumeClient config={config} />
}
