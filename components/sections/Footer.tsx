'use client'
import Link from 'next/link'
import { Terminal } from 'lucide-react'
import { useLocale } from '@/app/providers'

type Props = {
  name?: string
}

export default function Footer({ name }: Props) {
  const { locale, hasPublications } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  return (
    <footer className="border-t border-rule mt-24">
      <div className="max-w-5xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <img
            src="/brand-logo.png"
            alt="CICA"
            width={28}
            height={32}
            className="h-8 w-auto object-contain"
          />
          <p className="text-xs text-ink-muted">
            © {new Date().getFullYear()} {name || 'Emir Cica'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-sm text-ink-secondary">
          <Link href="/about" className="hover:text-ink transition-colors">
            {t('Hakkımda', 'About')}
          </Link>
          <Link href="/projects" className="hover:text-ink transition-colors">
            {t('Projeler', 'Projects')}
          </Link>
          <Link href="/blog" className="hover:text-ink transition-colors">
            Blog
          </Link>
          {hasPublications && (
            <Link href="/publications" className="hover:text-ink transition-colors">
              {t('Yayınlar', 'Publications')}
            </Link>
          )}
          <Link href="/skills" className="hover:text-ink transition-colors">
            {t('Yetenekler', 'Skills')}
          </Link>
          <Link href="/resume" className="hover:text-ink transition-colors">
            {t('Özgeçmiş', 'Resume')}
          </Link>
          <Link href="/contact" className="hover:text-ink transition-colors">
            {t('İletişim', 'Contact')}
          </Link>
          <Link
            href="/terminal"
            title="CLI / Terminal"
            aria-label="Terminal"
            className="text-ink-muted hover:text-cyan-500 transition-colors"
          >
            <Terminal className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </footer>
  )
}
