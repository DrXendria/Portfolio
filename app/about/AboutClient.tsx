'use client'
import Navbar from '@/components/sections/Navbar'
import AboutSection from '@/components/sections/AboutSection'
import TimelineSection from '@/components/sections/TimelineSection'
import Footer from '@/components/sections/Footer'
import type { SiteConfig, TimelineItem } from '@/lib/supabase'

export default function AboutClient({
  config,
  timeline,
}: {
  config: SiteConfig
  timeline: TimelineItem[]
}) {
  const fullName = `${config.hero_name || 'Emir'} ${config.hero_surname || 'Cica'}`.trim()

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <AboutSection config={config} />
        <TimelineSection items={timeline} />
      </main>
      <Footer name={fullName} />
    </div>
  )
}
