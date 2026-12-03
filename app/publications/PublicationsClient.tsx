'use client'
import Navbar from '@/components/sections/Navbar'
import PublicationsSection from '@/components/sections/PublicationsSection'
import Footer from '@/components/sections/Footer'
import type { Publication, SiteConfig } from '@/lib/supabase'

export default function PublicationsClient({
  publications,
  config,
}: {
  publications: Publication[]
  config: SiteConfig
}) {
  const fullName = `${config.hero_name || 'Emir'} ${config.hero_surname || 'Cica'}`.trim()

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <PublicationsSection publications={publications} />
      </main>
      <Footer name={fullName} />
    </div>
  )
}
