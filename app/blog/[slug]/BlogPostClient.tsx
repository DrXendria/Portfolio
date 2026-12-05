'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, ArrowUpRight, Calendar, Clock, List } from 'lucide-react'
import Navbar from '@/components/sections/Navbar'
import Footer from '@/components/sections/Footer'
import ReadingProgress from '@/components/ui/ReadingProgress'
import ShareButtons from '@/components/ui/ShareButtons'
import { estimateReadingTime, formatDate, isOptimizableImageUrl, slugify } from '@/lib/utils'
import { highlightCodeToHtml } from '@/lib/syntax-highlight'
import { getTagChipStyle } from '@/lib/neon-palette'
import { useLocale } from '@/app/providers'
import type { BlogPost } from '@/lib/supabase'

type TocItem = { id: string; text: string; level: number }

type Props = { post: BlogPost; relatedPosts?: BlogPost[] }

export default function BlogPostClient({ post, relatedPosts = [] }: Props) {
  const { locale } = useLocale()
  const contentRef = useRef<HTMLDivElement>(null)
  const [toc, setToc] = useState<TocItem[]>([])
  const [activeId, setActiveId] = useState('')
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const title = locale === 'en' ? post.title_en || post.title : post.title
  const excerpt = locale === 'en' ? post.excerpt_en || post.excerpt : post.excerpt
  const content = locale === 'en' ? post.content_en || post.content : post.content
  const readMins = estimateReadingTime(content)

  // Increment view counter silently (visible only in admin panel)
  useEffect(() => {
    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'blog', id: post.id }),
    }).catch(() => {})
  }, [post.id])

  // Build Table of Contents & inject Copy buttons on every <pre> code block
  useEffect(() => {
    const root = contentRef.current
    if (!root) return

    // 1. Extract h2/h3 headings for TOC
    const headings = Array.from(root.querySelectorAll('h2, h3'))
    const usedIds = new Set<string>()
    const items: TocItem[] = headings.map((el, idx) => {
      const text = el.textContent?.trim() || ''
      let id = slugify(text) || `section-${idx + 1}`
      while (usedIds.has(id)) id = `${id}-${idx}`
      usedIds.add(id)
      el.id = id
      el.classList.add('scroll-mt-24')
      return { id, text, level: el.tagName === 'H3' ? 3 : 2 }
    })
    setToc(items)

    // 2. Track active heading on scroll
    let observer: IntersectionObserver | null = null
    if (headings.length > 0) {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.find((e) => e.isIntersecting)
          if (visible?.target.id) setActiveId(visible.target.id)
        },
        { rootMargin: '-80px 0px -65% 0px', threshold: 0.1 }
      )
      headings.forEach((h) => observer!.observe(h))
    }

    // 3. Inject Copy button into every <pre> block
    const preBlocks = Array.from(root.querySelectorAll('pre'))
    const cleanups: (() => void)[] = []

    preBlocks.forEach((pre) => {
      pre.style.position = 'relative'
      const codeEl = pre.querySelector('code')
      const rawCode = codeEl?.textContent || pre.textContent || ''
      if (codeEl && rawCode && !codeEl.dataset.highlighted) {
        codeEl.innerHTML = highlightCodeToHtml(rawCode)
        codeEl.dataset.highlighted = '1'
      }

      const existing = pre.querySelector('.code-copy-btn')
      if (existing) existing.remove()

      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className =
        'code-copy-btn absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md text-[11px] font-mono bg-white/10 hover:bg-orange-500/25 text-zinc-200 hover:text-orange-300 border border-white/15 transition-colors'
      btn.textContent = locale === 'en' ? 'Copy' : 'Kopyala'

      const onClick = async () => {
        try {
          await navigator.clipboard.writeText(rawCode)
          btn.textContent = locale === 'en' ? 'Copied ✓' : 'Kopyalandı ✓'
          setTimeout(() => {
            btn.textContent = locale === 'en' ? 'Copy' : 'Kopyala'
          }, 1800)
        } catch {
          btn.textContent = 'Error'
        }
      }

      btn.addEventListener('click', onClick)
      pre.appendChild(btn)
      cleanups.push(() => {
        btn.removeEventListener('click', onClick)
        btn.remove()
      })
    })

    return () => {
      observer?.disconnect()
      cleanups.forEach((fn) => fn())
    }
  }, [content, locale])

  const hasToc = toc.length >= 2

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <ReadingProgress />
      <Navbar />
      <main id="main-content" className="flex-1">
        <div
          className={`mx-auto px-6 py-14 sm:py-20 ${
            hasToc ? 'max-w-5xl' : 'max-w-3xl'
          }`}
        >
          <div className={hasToc ? 'grid lg:grid-cols-12 gap-12 items-start' : ''}>
            <article className={hasToc ? 'lg:col-span-8 min-w-0' : ''}>
              <Link
                href="/blog"
                className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-accent transition-colors mb-8"
              >
                <ArrowLeft className="w-4 h-4" />
                {t('Bloga Dön', 'Back to Blog')}
              </Link>

              {post.tags && post.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {post.tags.map((tag, idx) => (
                    <span
                      key={tag}
                      style={getTagChipStyle(idx)}
                      className="tag-chip font-mono text-xs px-2.5 py-1 rounded-md border cursor-default"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-ink leading-tight">
                {title}
              </h1>

              {excerpt && (
                <p className="text-lg text-ink-secondary leading-relaxed mt-4">{excerpt}</p>
              )}

              <div className="flex flex-wrap items-center gap-5 mt-6 pb-8 border-b border-rule text-xs text-ink-muted">
                {post.published_at && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-cyan-500" />
                    {formatDate(post.published_at, locale)}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-orange-500" />
                  {readMins} {t('dk okuma', 'min read')}
                </span>
              </div>

              {/* Mobile TOC */}
              {hasToc && (
                <nav
                  aria-label="Table of contents"
                  className="lg:hidden mt-6 rounded-xl border border-rule bg-card p-4"
                >
                  <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink-muted mb-3">
                    <List className="w-3.5 h-3.5 text-accent" />
                    {t('İçindekiler', 'On this page')}
                  </p>
                  <ul className="space-y-1.5 text-sm">
                    {toc.map((item) => (
                      <li key={item.id} className={item.level === 3 ? 'pl-4' : ''}>
                        <a
                          href={`#${item.id}`}
                          className="text-ink-secondary hover:text-accent transition-colors"
                        >
                          {item.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}

              {post.cover_image && (
                <div className="my-8 relative aspect-[16/9] rounded-2xl overflow-hidden border border-rule shadow-md bg-card">
                  <Image
                    src={post.cover_image}
                    alt={title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 768px"
                    unoptimized={!isOptimizableImageUrl(post.cover_image)}
                    className="object-cover"
                  />
                </div>
              )}

              <div
                ref={contentRef}
                className="prose-content mt-8"
                dangerouslySetInnerHTML={{ __html: content }}
              />

              <div className="mt-10 pt-6 border-t border-rule">
                <ShareButtons title={title} path={`/blog/${post.slug}`} />
              </div>
            </article>

            {/* Desktop sticky TOC */}
            {hasToc && (
              <aside className="hidden lg:block lg:col-span-4 sticky top-24">
                <div className="card-elevated rounded-2xl p-5">
                  <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink-muted mb-4">
                    <List className="w-3.5 h-3.5 text-accent" />
                    {t('İçindekiler', 'On this page')}
                  </p>
                  <ul className="space-y-2 text-sm border-l border-rule pl-3">
                    {toc.map((item) => {
                      const isActive = activeId === item.id
                      return (
                        <li key={item.id} className={item.level === 3 ? 'pl-3' : ''}>
                          <a
                            href={`#${item.id}`}
                            className={`block transition-colors ${
                              isActive
                                ? 'text-accent font-medium'
                                : 'text-ink-secondary hover:text-ink'
                            }`}
                          >
                            {item.text}
                          </a>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              </aside>
            )}
          </div>

          {relatedPosts.length > 0 && (
            <section className="mt-16 pt-12 border-t border-rule">
              <div className="flex items-center justify-between gap-4 mb-6">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                  {t('Diğer Yazılar', 'More Articles')}
                </h2>
                <Link
                  href="/blog"
                  className="text-xs font-mono text-accent hover:underline"
                >
                  {t('Tümünü gör →', 'View all →')}
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {relatedPosts.map((rel) => {
                  const relTitle = locale === 'en' ? rel.title_en || rel.title : rel.title
                  const relContent = locale === 'en' ? rel.content_en || rel.content : rel.content
                  const relMins = estimateReadingTime(relContent)
                  return (
                    <Link
                      key={rel.id}
                      href={`/blog/${rel.slug}`}
                      className="group card-elevated card-neon-cyan rounded-2xl p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-all"
                    >
                      <div>
                        <div className="flex items-center gap-3 text-[11px] font-mono text-ink-muted mb-2.5">
                          {rel.published_at && (
                            <span>{formatDate(rel.published_at, locale)}</span>
                          )}
                          <span>· {relMins} {t('dk', 'min')}</span>
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-base font-bold text-ink group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors leading-snug line-clamp-2">
                            {relTitle}
                          </h3>
                          <ArrowUpRight className="w-4 h-4 text-ink-muted group-hover:text-cyan-500 shrink-0 mt-0.5" />
                        </div>
                      </div>
                      {rel.tags && rel.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {rel.tags.slice(0, 3).map((tag, idx) => (
                            <span
                              key={tag}
                              style={getTagChipStyle(idx)}
                              className="tag-chip font-mono text-[10px] px-2 py-0.5 rounded border"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </Link>
                  )
                })}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}
