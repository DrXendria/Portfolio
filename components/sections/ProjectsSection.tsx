'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight, ExternalLink, Github } from 'lucide-react'
import SectionHeader from '@/components/ui/SectionHeader'
import { useLocale } from '@/app/providers'
import { getTagChipStyle } from '@/lib/neon-palette'
import { isOptimizableImageUrl } from '@/lib/utils'
import type { Project } from '@/lib/supabase'

type Props = {
  projects: Project[]
  showAllLink?: boolean
  enableFilter?: boolean
}

const coverBgTones = [
  'bg-gradient-to-br from-orange-500/20 via-amber-500/10 to-cyan-500/15 text-orange-600 dark:text-orange-300',
  'bg-gradient-to-br from-cyan-500/20 via-sky-500/10 to-orange-500/15 text-cyan-700 dark:text-cyan-300',
  'bg-gradient-to-br from-amber-500/20 via-orange-500/12 to-rose-500/15 text-amber-700 dark:text-amber-300',
]

export default function ProjectsSection({
  projects,
  showAllLink = false,
  enableFilter = false,
}: Props) {
  const { locale } = useLocale()
  const [selectedTech, setSelectedTech] = useState<string | null>(null)
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const allTechs = useMemo(() => {
    const set = new Set<string>()
    projects.forEach((p) => (p.tech_stack || []).forEach((tech) => set.add(tech)))
    return Array.from(set).slice(0, 12)
  }, [projects])

  const filtered = useMemo(() => {
    if (!selectedTech) return projects
    return projects.filter((p) => (p.tech_stack || []).includes(selectedTech))
  }, [projects, selectedTech])

  return (
    <section className="max-w-5xl mx-auto px-6 py-20 border-t border-rule">
      <SectionHeader
        index={t('Projeler', 'Projects')}
        title={t('Seçilmiş Çalışmalar', 'Selected Projects')}
        subtitle={t(
          'Geliştirdiğim web uygulamaları, araçlar ve yan projeler.',
          'Web applications, tools, and side projects I have built.'
        )}
        tone="cyan"
        actionHref={showAllLink ? '/projects' : undefined}
        actionLabel={showAllLink ? t('Tüm Projeler', 'All Projects') : undefined}
      />

      {enableFilter && allTechs.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-8">
          <button
            type="button"
            onClick={() => setSelectedTech(null)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all border ${
              selectedTech === null
                ? 'btn-neon border-transparent'
                : 'bg-card text-ink-secondary border-rule hover:border-orange-500/45 hover:text-ink'
            }`}
          >
            {t('Tümü', 'All')}
          </button>
          {allTechs.map((tech) => (
            <button
              key={tech}
              type="button"
              onClick={() => setSelectedTech(selectedTech === tech ? null : tech)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                selectedTech === tech
                  ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/45 shadow-[0_0_14px_-4px_var(--neon-cyan)]'
                  : 'bg-card text-ink-secondary border-rule hover:border-cyan-500/40 hover:text-ink'
              }`}
            >
              {tech}
            </button>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {filtered.map((p, idx) => {
          const title = locale === 'en' ? p.title_en || p.title : p.title
          const description =
            locale === 'en' ? p.description_en || p.description : p.description
          const href = `/projects/${p.slug || p.id}`
          const coverTone = coverBgTones[idx % coverBgTones.length]

          return (
            <article
              key={p.id}
              className="group card-elevated card-neon rounded-2xl overflow-hidden flex flex-col hover:-translate-y-1"
            >
              <Link href={href} className="block flex-1 focus-visible:outline-none">
                <div className="aspect-[16/9] relative overflow-hidden border-b border-rule">
                  {p.image_url ? (
                    <Image
                      src={p.image_url}
                      alt={title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      unoptimized={!isOptimizableImageUrl(p.image_url)}
                      className="object-cover group-hover:scale-[1.04] transition-transform duration-500"
                    />
                  ) : (
                    <div
                      className={`w-full h-full flex items-center justify-center p-8 ${coverTone}`}
                    >
                      <span className="font-display font-bold text-xl text-center">
                        {title}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-6 pb-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="font-display text-xl font-bold text-ink group-hover:text-accent transition-colors">
                      {title}
                    </h3>
                    <ArrowUpRight className="w-4 h-4 text-ink-muted group-hover:text-accent shrink-0 mt-1.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>

                  <p className="text-sm text-ink-secondary leading-relaxed line-clamp-3">
                    {description}
                  </p>

                  {p.tech_stack && p.tech_stack.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {p.tech_stack.slice(0, 5).map((tech, tIdx) => (
                        <span
                          key={tech}
                          style={getTagChipStyle(tIdx)}
                          className="tag-chip font-mono text-[11px] px-2.5 py-0.5 rounded-md border"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>

              <div className="px-6 py-3.5 border-t border-rule flex items-center justify-between gap-3 text-xs font-medium">
                <Link href={href} className="text-accent hover:underline">
                  {t('Detayları gör →', 'View details →')}
                </Link>
                <div className="flex items-center gap-4">
                  {p.live_url && (
                    <a
                      href={p.live_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-ink-secondary hover:text-cyan-500 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {t('Canlı', 'Live')}
                    </a>
                  )}
                  {p.github_url && (
                    <a
                      href={p.github_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${title} GitHub`}
                      className="inline-flex items-center gap-1 text-ink-secondary hover:text-ink transition-colors"
                    >
                      <Github className="w-3.5 h-3.5" />
                      GitHub
                    </a>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="card-elevated rounded-2xl py-14 text-center">
          <p className="text-sm text-ink-muted">
            {t('Henüz proje bulunmuyor.', 'No projects listed yet.')}
          </p>
        </div>
      )}
    </section>
  )
}
