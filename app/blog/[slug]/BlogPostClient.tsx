'use client'
import Link from 'next/link'
import { ArrowLeft, Calendar, Clock } from 'lucide-react'
import Navbar from '@/components/sections/Navbar'
import Footer from '@/components/sections/Footer'
import { estimateReadingTime, formatDate } from '@/lib/utils'
import { useLocale } from '@/app/providers'
import type { BlogPost } from '@/lib/supabase'

type Props = { post: BlogPost }

export default function BlogPostClient({ post }: Props) {
  const { locale } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const title = locale === 'en' ? post.title_en || post.title : post.title
  const excerpt = locale === 'en' ? post.excerpt_en || post.excerpt : post.excerpt
  const content = locale === 'en' ? post.content_en || post.content : post.content
  const readMins = estimateReadingTime(content)

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main className="flex-1">
        <article className="max-w-3xl mx-auto px-6 py-14 sm:py-20">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-accent transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('Bloga Dön', 'Back to Blog')}
          </Link>

          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="font-mono text-xs px-2.5 py-1 rounded-md bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20"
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
                <Calendar className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                {formatDate(post.published_at, locale)}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              {readMins} {t('dk okuma', 'min read')}
            </span>
          </div>

          {post.cover_image && (
            <div className="my-8 rounded-2xl overflow-hidden border border-rule shadow-md bg-card">
              <img
                src={post.cover_image}
                alt={title}
                className="w-full h-auto max-h-[440px] object-cover"
              />
            </div>
          )}

          <div
            className="prose-content mt-8"
            dangerouslySetInnerHTML={{ __html: content }}
          />
        </article>
      </main>
      <Footer />
    </div>
  )
}
