'use client'
import { ArrowLeft, Download, ExternalLink, FileText } from 'lucide-react'
import Link from 'next/link'
import Navbar from '@/components/sections/Navbar'
import Footer from '@/components/sections/Footer'
import Button from '@/components/ui/Button'
import { useLocale } from '@/app/providers'
import type { SiteConfig } from '@/lib/supabase'

type Props = {
  config: SiteConfig
}

function resolveCvUrls(rawUrl: string) {
  const trimmed = rawUrl.trim()
  if (!trimmed) {
    return { embedUrl: '', openUrl: '', downloadUrl: '' }
  }

  // Support Google Drive share links automatically
  const driveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)
  const driveIdParam = trimmed.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([a-zA-Z0-9_-]+)/)
  const driveId = driveFileMatch?.[1] || driveIdParam?.[1]

  if (driveId) {
    return {
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      openUrl: `https://drive.google.com/file/d/${driveId}/view`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${driveId}`,
    }
  }

  return {
    embedUrl: `${trimmed}${trimmed.includes('#') ? '' : '#view=FitH'}`,
    openUrl: trimmed,
    downloadUrl: trimmed,
  }
}

export default function ResumeClient({ config }: Props) {
  const { locale } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const fullName = `${config.hero_name || 'Emir'} ${config.hero_surname || 'Cica'}`.trim()
  const cvUrl = config.cv_url?.trim() || ''
  const { embedUrl, openUrl, downloadUrl } = resolveCvUrls(cvUrl)

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />

      <main id="main-content" className="flex-1 max-w-5xl w-full mx-auto px-6 py-10 sm:py-14">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted hover:text-accent transition-colors mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t('Hakkımda', 'About')}
            </Link>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
              {t('Özgeçmiş (CV)', 'Resume (CV)')}
            </h1>
          </div>

          {cvUrl && (
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={openUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rule-strong bg-card text-xs sm:text-sm font-medium text-ink-secondary hover:text-ink hover:border-orange-500/45 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                {t('Yeni Sekmede Aç', 'Open in New Tab')}
              </a>
              <a
                href={downloadUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs sm:text-sm font-semibold shadow-[0_0_20px_-6px_var(--neon-orange)] transition-all"
              >
                <Download className="w-4 h-4" />
                {t('PDF İndir', 'Download PDF')}
              </a>
            </div>
          )}
        </div>

        {cvUrl ? (
          <div className="card-elevated card-neon rounded-2xl overflow-hidden">
            <iframe
              src={embedUrl}
              title={`${fullName} — CV`}
              allow="autoplay"
              className="w-full h-[78vh] min-h-[620px] bg-white"
            />
            <div className="px-5 py-3 border-t border-rule bg-elevated/60 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
              <span>
                {t(
                  'Tarayıcın PDF önizlemeyi göstermiyorsa doğrudan indirebilir veya yeni sekmede açabilirsin.',
                  'If your browser does not display inline PDFs, open it in a new tab or download it directly.'
                )}
              </span>
              <a
                href={openUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-accent hover:underline"
              >
                {t('Doğrudan Aç →', 'Open Directly →')}
              </a>
            </div>
          </div>
        ) : (
          <div className="card-elevated rounded-2xl p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6 text-accent" />
            </div>
            <h2 className="font-display text-xl font-bold text-ink">
              {t('Henüz CV yüklenmedi', 'No resume uploaded yet')}
            </h2>
            <p className="text-sm text-ink-secondary max-w-md mx-auto">
              {t(
                'Güncel özgeçmiş dosyası yakında burada yayınlanacak.',
                'The latest resume PDF will be available here soon.'
              )}
            </p>
            <div className="pt-2">
              <Button href="/contact" variant="ghost" size="sm">
                {t('İletişime Geç', 'Contact Me')}
              </Button>
            </div>
          </div>
        )}
      </main>

      <Footer name={fullName} />
    </div>
  )
}
