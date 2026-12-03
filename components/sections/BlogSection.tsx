'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight, Calendar, Clock, Search } from 'lucide-react'
import SectionHeader from '@/components/ui/SectionHeader'
import { estimateReadingTime, formatDate, isOptimizableImageUrl } from '@/lib/utils'
import { getTagChipStyle } from '@/lib/neon-palette'
import { useLocale } from '@/app/providers'
import type { BlogPost } from '@/lib/supabase'

type Props = {
  posts: BlogPost[]
  showAllLink?: boolean
  enableFilter?: boolean
}

export default function BlogSection({
  posts,
  showAllLink = false,
  enableFilter = false,
}: Props) {
  const { locale } = useLocale()
  const [query, setQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const allTags = useMemo(() => {
    const set = new Set<string>()
    posts.forEach((p) => (p.tags || []).forEach((tag) => set.add(tag)))
    return Array.from(set).slice(0, 12)
  }, [posts])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return posts.filter((p) => {
      if (selectedTag && !(p.tags || []).includes(selectedTag)) return false
      if (!q) return true
      const title = (locale === 'en' ? p.title_en || p.title : p.title).toLowerCase()
      const excerpt = (locale === 'en' ? p.excerpt_en || p.excerpt : p.excerpt || '').toLowerCase()
      return title.includes(q) || excerpt.includes(q)
    })
  }, [posts, query, selectedTag, locale])

  return (
    <section className="max-w-5xl mx-auto px-6 py-20 border-t border-rule">
      <SectionHeader
        index="Blog"
        title={t('Yazılar & Notlar', 'Writing & Notes')}
        subtitle={t(
          'Siber güvenlik, web geliştirme ve öğrendiklerim üzerine yazılar.',
          'Notes on security, web development, and things I learn along the way.'
        )}
        tone="violet"
        actionHref={showAllLink ? '/blog' : undefined}
        actionLabel={showAllLink ? t('Tüm Yazılar', 'All Posts') : undefined}
      />

      {enableFilter && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-8">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Yazılarda ara...', 'Search articles...')}
              className="w-full rounded-xl bg-card border border-rule-strong pl-10 pr-4 py-2 text-sm text-ink placeholder:text-ink-muted outline-none focus:border-accent"
            />
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                  selectedTag === null
                    ? 'btn-neon border-transparent'
                    : 'bg-card text-ink-secondary border-rule hover:border-cyan-500/40'
                }`}
              >
                {t('Tümü', 'All')}
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-xs border transition-all ${
                    selectedTag === tag
                      ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/45 shadow-[0_0_14px_-4px_var(--neon-cyan)]'
                      : 'bg-card text-ink-secondary border-rule hover:border-cyan-500/40'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {filtered.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-6">
          {filtered.map((p) => {
            const title = locale === 'en' ? p.title_en || p.title : p.title
            const excerpt = locale === 'en' ? p.excerpt_en || p.excerpt : p.excerpt
            const content = locale === 'en' ? p.content_en || p.content : p.content
            const readMins = estimateReadingTime(content)

            return (
              <Link
                key={p.id}
                href={`/blog/${p.slug}`}
                className="group card-elevated card-neon-cyan rounded-2xl overflow-hidden flex flex-col hover:-translate-y-1"
              >
                {p.cover_image ? (
                  <div className="aspect-[16/9] relative overflow-hidden border-b border-rule">
                    <Image
                      src={p.cover_image}
                      alt={title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      unoptimized={!isOptimizableImageUrl(p.cover_image)}
                      className="object-cover group-hover:scale-[1.04] transition-transform duration-500"
                    />
                  </div>
                ) : (
                  <div className="h-1.5 w-full bg-gradient-to-r from-cyan-400 via-sky-500 to-orange-500" />
                )}

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted mb-3">
                      {p.published_at && (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-cyan-500" />
                          {formatDate(p.published_at, locale)}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-orange-500" />
                        {readMins} {t('dk okuma', 'min read')}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-ink group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors leading-snug">
                        {title}
                      </h3>
                      <ArrowUpRight className="w-4 h-4 text-ink-muted group-hover:text-cyan-500 shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>

                    {excerpt && (
                      <p className="text-sm text-ink-secondary leading-relaxed mt-2 line-clamp-2">
                        {excerpt}
                      </p>
                    )}
                  </div>

                  {p.tags && p.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-5 pt-4 border-t border-rule">
                      {p.tags.slice(0, 4).map((tag, idx) => (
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
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="card-elevated rounded-2xl py-14 text-center">
          <p className="text-sm text-ink-muted">
            {t('Henüz yazı bulunmuyor.', 'No articles published yet.')}
          </p>
        </div>
      )}
    </section>
  )
}
