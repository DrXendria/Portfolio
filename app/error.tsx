'use client'
import { useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import Navbar from '@/components/sections/Navbar'
import Footer from '@/components/sections/Footer'
import { useLocale } from '@/app/providers'

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const { locale } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  useEffect(() => {
    if (error?.digest) {
      console.error('App error digest:', error.digest)
    }
  }, [error?.digest])

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1 flex items-center justify-center px-6 py-24">
        <div className="text-center max-w-md">
          <span className="inline-block font-mono text-xs font-semibold px-3 py-1 rounded-full bg-orange-500/12 text-accent border border-orange-500/25 mb-4">
            500
          </span>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink mb-4">
            {t('Bir şeyler ters gitti', 'Something went wrong')}
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed mb-8">
            {t(
              'Beklenmeyen bir hata oluştu. Sayfayı yeniden yükleyebilir veya ana sayfaya dönebilirsin.',
              'An unexpected error occurred. You can try loading this page again or return home.'
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-5 py-2.5 text-sm font-medium transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              {t('Tekrar Dene', 'Try Again')}
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-rule-strong bg-card hover:border-orange-500/45 text-ink px-5 py-2.5 text-sm font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {t('Ana Sayfaya Dön', 'Back to Home')}
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
