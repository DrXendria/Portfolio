'use client'
import { useState } from 'react'
import { BookOpen, Check, ChevronDown, ChevronUp, Copy, ExternalLink, FileText } from 'lucide-react'
import toast from 'react-hot-toast'
import SectionHeader from '@/components/ui/SectionHeader'
import { useLocale } from '@/app/providers'
import { getTagChipStyle } from '@/lib/neon-palette'
import type { Publication, PublicationStatus } from '@/lib/supabase'

const STATUS_META: Record<
  PublicationStatus,
  { tr: string; en: string; cls: string }
> = {
  published: {
    tr: 'Yayınlandı',
    en: 'Published',
    cls: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  },
  accepted: {
    tr: 'Kabul Edildi',
    en: 'Accepted',
    cls: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
  },
  preprint: {
    tr: 'Preprint',
    en: 'Preprint',
    cls: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/30',
  },
  under_review: {
    tr: 'İncelemede',
    en: 'Under Review',
    cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-500/30',
  },
}

function buildBibtex(pub: Publication, title: string): string {
  const firstWord = (pub.authors || 'cica').split(/[,\s]+/)[0]?.toLowerCase() || 'cica'
  const key = `${firstWord.replace(/[^a-z0-9]/g, '')}${pub.year || '2026'}`
  const lines = [
    `@article{${key},`,
    `  title   = {${title}},`,
    ...(pub.authors ? [`  author  = {${pub.authors}},`] : []),
    ...(pub.venue ? [`  journal = {${pub.venue}},`] : []),
    ...(pub.year ? [`  year    = {${pub.year}},`] : []),
    ...(pub.doi ? [`  doi     = {${pub.doi.replace(/^https?:\/\/doi\.org\//i, '')}},`] : []),
    ...(pub.url ? [`  url     = {${pub.url}},`] : []),
    '}',
  ]
  return lines.join('\n')
}

function renderAuthors(authors: string) {
  const parts = authors.split(/(Emir Cica)/gi)
  return parts.map((part, i) =>
    part.toLowerCase() === 'emir cica' ? (
      <strong key={i} className="text-ink font-semibold">
        {part}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

export default function PublicationsSection({
  publications,
  showAllLink = false,
}: {
  publications: Publication[]
  showAllLink?: boolean
}) {
  const { locale } = useLocale()
  const [openAbstractId, setOpenAbstractId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  if (!publications || publications.length === 0) return null

  const sorted = [...publications].sort((a, b) => a.order_index - b.order_index)

  const copyBibtex = async (pub: Publication, title: string) => {
    try {
      await navigator.clipboard.writeText(buildBibtex(pub, title))
      setCopiedId(pub.id)
      toast.success(t('BibTeX kopyalandı', 'BibTeX copied'))
      setTimeout(() => setCopiedId((prev) => (prev === pub.id ? null : prev)), 2000)
    } catch {
      toast.error(t('Kopyalanamadı', 'Could not copy'))
    }
  }

  return (
    <section className="max-w-5xl mx-auto px-6 py-20 border-t border-rule">
      <SectionHeader
        index={t('Yayınlar', 'Publications')}
        title={t('Akademik Yayınlar & Makaleler', 'Publications & Research')}
        tone="violet"
        actionHref={showAllLink ? '/publications' : undefined}
        actionLabel={showAllLink ? t('Tüm Yayınlar', 'All Publications') : undefined}
      />

      <div className="space-y-5">
        {sorted.map((pub) => {
          const title = locale === 'en' ? pub.title_en || pub.title : pub.title
          const abstract =
            locale === 'en' ? pub.abstract_en || pub.abstract : pub.abstract
          const status = STATUS_META[pub.status] || STATUS_META.published
          const isOpen = openAbstractId === pub.id
          const cleanDoi = pub.doi?.replace(/^https?:\/\/doi\.org\//i, '').trim()
          const doiHref = cleanDoi ? `https://doi.org/${cleanDoi}` : ''

          return (
            <article
              key={pub.id}
              className="card-elevated card-neon rounded-2xl p-6 sm:p-7 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`font-mono text-[11px] font-medium px-2.5 py-0.5 rounded-md border ${status.cls}`}
                  >
                    {locale === 'en' ? status.en : status.tr}
                  </span>
                  {pub.year && (
                    <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-elevated border border-rule text-ink-secondary">
                      {pub.year}
                    </span>
                  )}
                </div>

                {pub.venue && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted">
                    <BookOpen className="w-3.5 h-3.5 text-violet-500" />
                    {pub.venue}
                  </span>
                )}
              </div>

              <div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-ink leading-snug">
                  {title}
                </h3>
                {pub.authors && (
                  <p className="text-sm text-ink-secondary mt-2 leading-relaxed">
                    {renderAuthors(pub.authors)}
                  </p>
                )}
              </div>

              {pub.tags && pub.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {pub.tags.map((tag, idx) => (
                    <span
                      key={tag}
                      style={getTagChipStyle(idx)}
                      className="tag-chip font-mono text-[11px] px-2.5 py-0.5 rounded-md border"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {isOpen && abstract && (
                <div className="rounded-xl border border-rule bg-elevated/60 p-4 text-sm text-ink-secondary leading-relaxed whitespace-pre-line">
                  {abstract}
                </div>
              )}

              <div className="pt-3 border-t border-rule flex flex-wrap items-center gap-3 text-xs font-mono">
                {abstract && (
                  <button
                    type="button"
                    onClick={() => setOpenAbstractId((prev) => (prev === pub.id ? null : pub.id))}
                    className="inline-flex items-center gap-1 text-ink-secondary hover:text-accent transition-colors"
                  >
                    {isOpen ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        {t('Özeti Gizle', 'Hide Abstract')}
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        {t('Özet', 'Abstract')}
                      </>
                    )}
                  </button>
                )}

                {doiHref && (
                  <a
                    href={doiHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400 hover:underline"
                  >
                    DOI: {cleanDoi}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                {pub.url && (
                  <a
                    href={pub.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-accent hover:underline"
                  >
                    {t('Makaleyi Oku', 'Read Paper')}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                {pub.pdf_url && (
                  <a
                    href={pub.pdf_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-ink-secondary hover:text-ink"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    PDF
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => copyBibtex(pub, title)}
                  className="inline-flex items-center gap-1 text-ink-muted hover:text-ink ml-auto transition-colors"
                >
                  {copiedId === pub.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      BibTeX
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      BibTeX
                    </>
                  )}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
