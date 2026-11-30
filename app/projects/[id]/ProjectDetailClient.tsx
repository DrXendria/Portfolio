'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ExternalLink, Eye, Github } from 'lucide-react'
import Navbar from '@/components/sections/Navbar'
import Footer from '@/components/sections/Footer'
import { useLocale } from '@/app/providers'
import type { Project } from '@/lib/supabase'

type Props = { project: Project }

export default function ProjectDetailClient({ project }: Props) {
  const { locale } = useLocale()
  const [views, setViews] = useState<number>(project.views ?? 0)
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  useEffect(() => {
    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'project', id: project.id }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.views === 'number') setViews(d.views)
      })
      .catch(() => {})
  }, [project.id])

  const title = locale === 'en' ? project.title_en || project.title : project.title
  const summary =
    locale === 'en' ? project.description_en || project.description : project.description
  const longDescription =
    locale === 'en'
      ? project.long_description_en ||
        project.long_description ||
        project.description_en ||
        project.description
      : project.long_description || project.description

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main className="flex-1">
        <article className="max-w-3xl mx-auto px-6 py-14 sm:py-20">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-accent transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('Projelere Dön', 'Back to Projects')}
          </Link>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-ink leading-tight">
            {title}
          </h1>

          {summary && summary !== longDescription && (
            <p className="text-lg text-ink-secondary leading-relaxed mt-4">{summary}</p>
          )}

          {views > 0 && (
            <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted mt-4 tabular-nums">
              <Eye className="w-3.5 h-3.5 text-cyan-500" />
              {views} {t('görüntülenme', 'views')}
            </p>
          )}

          {project.tech_stack && project.tech_stack.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-6">
              {project.tech_stack.map((tech, idx) => (
                <span
                  key={tech}
                  className={`font-mono text-xs px-3 py-1 rounded-md border ${
                    idx % 2 === 0
                      ? 'bg-orange-500/10 text-orange-600 dark:text-orange-300 border-orange-500/25'
                      : 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25'
                  }`}
                >
                  {tech}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 mt-7">
            {project.live_url && (
              <a
                href={project.live_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl btn-neon px-5 py-2.5 text-sm font-medium transition-all"
              >
                <ExternalLink className="w-4 h-4" />
                {t('Canlıya Git', 'View Live')}
              </a>
            )}
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-card border border-rule-strong text-ink hover:border-orange-500/50 px-5 py-2.5 text-sm font-medium transition-colors"
              >
                <Github className="w-4 h-4 text-accent" />
                GitHub
              </a>
            )}
          </div>

          {project.image_url && (
            <div className="mt-10 rounded-2xl overflow-hidden border border-rule shadow-md bg-card">
              <img
                src={project.image_url}
                alt={title}
                className="w-full h-auto max-h-[480px] object-cover"
              />
            </div>
          )}

          {longDescription && (
            <div className="mt-10 pt-8 border-t border-rule">
              <p className="text-base text-ink-secondary leading-[1.85] whitespace-pre-line">
                {longDescription}
              </p>
            </div>
          )}
        </article>
      </main>
      <Footer />
    </div>
  )
}
