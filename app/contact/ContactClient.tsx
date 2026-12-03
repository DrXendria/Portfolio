'use client'
import Navbar from '@/components/sections/Navbar'
import ContactSection from '@/components/sections/ContactSection'
import Footer from '@/components/sections/Footer'
import type { SiteConfig } from '@/lib/supabase'

export default function ContactClient({ config }: { config: SiteConfig }) {
  const fullName = `${config.hero_name || 'Emir'} ${config.hero_surname || 'Cica'}`.trim()

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <ContactSection config={config} />
      </main>
      <Footer name={fullName} />
    </div>
  )
}
