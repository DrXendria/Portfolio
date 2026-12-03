'use client'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import Navbar from '@/components/sections/Navbar'
import Footer from '@/components/sections/Footer'
import { useLocale } from '@/app/providers'

export default function NotFound() {
  const { locale } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1 flex items-center justify-center px-6 py-24">
        <div className="text-center max-w-md">
          <span className="inline-block font-mono text-xs font-semibold px-3 py-1 rounded-full bg-orange-500/12 text-accent border border-orange-500/25 mb-4">
            404
          </span>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink mb-4">
            {t('Sayfa bulunamadı', 'Page not found')}
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed mb-8">
            {t(
              'Aradığın sayfa taşınmış, kaldırılmış veya hiç var olmamış olabilir.',
              'The page you are looking for may have been moved, removed, or never existed.'
            )}
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-5 py-2.5 text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('Ana Sayfaya Dön', 'Back to Home')}
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  )
}
