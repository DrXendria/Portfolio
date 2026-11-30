'use client'
import Link from 'next/link'
import { ArrowLeft, ExternalLink, Github } from 'lucide-react'
import Navbar from '@/components/sections/Navbar'
import Footer from '@/components/sections/Footer'
import { useLocale } from '@/app/providers'
import type { Project } from '@/lib/supabase'

type Props = { project: Project }

export default function ProjectDetailClient({ project }: Props) {
  const { locale } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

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

          {project.tech_stack && project.tech_stack.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-6">
              {project.tech_stack.map((tech) => (
                <span
                  key={tech}
                  className="font-mono text-xs px-3 py-1 rounded-md bg-elevated text-ink-secondary border border-rule"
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
                className="inline-flex items-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-5 py-2.5 text-sm font-medium transition-colors shadow-sm"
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
                className="inline-flex items-center gap-2 rounded-xl bg-card border border-rule-strong text-ink hover:border-ink/40 px-5 py-2.5 text-sm font-medium transition-colors"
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
