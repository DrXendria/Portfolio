'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Github,
  X,
  ZoomIn,
} from 'lucide-react'
import Navbar from '@/components/sections/Navbar'
import Footer from '@/components/sections/Footer'
import { useLocale } from '@/app/providers'
import type { Project } from '@/lib/supabase'

type Props = { project: Project }

export default function ProjectDetailClient({ project }: Props) {
  const { locale } = useLocale()
  const [views, setViews] = useState<number>(project.views ?? 0)
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null)
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const allImages = useMemo(() => {
    const list: string[] = []
    if (project.image_url) list.push(project.image_url)
    for (const img of project.gallery || []) {
      if (img && !list.includes(img)) list.push(img)
    }
    return list
  }, [project.image_url, project.gallery])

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

  useEffect(() => {
    if (lightboxIdx === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null)
      else if (e.key === 'ArrowRight')
        setLightboxIdx((i) => (i === null ? null : (i + 1) % allImages.length))
      else if (e.key === 'ArrowLeft')
        setLightboxIdx((i) =>
          i === null ? null : (i - 1 + allImages.length) % allImages.length
        )
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxIdx, allImages.length])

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

  const galleryExtras = (project.gallery || []).filter((g) => g && g !== project.image_url)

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
            <button
              type="button"
              onClick={() => setLightboxIdx(0)}
              className="group relative block w-full mt-10 rounded-2xl overflow-hidden border border-rule shadow-md bg-card text-left"
            >
              <img
                src={project.image_url}
                alt={title}
                className="w-full h-auto max-h-[480px] object-cover group-hover:scale-[1.01] transition-transform duration-300"
              />
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-black/70 text-white px-2.5 py-1 text-xs font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                <ZoomIn className="w-3.5 h-3.5" />
                {t('Büyüt', 'Zoom')}
              </span>
            </button>
          )}

          {longDescription && (
            <div className="mt-10 pt-8 border-t border-rule">
              <p className="text-base text-ink-secondary leading-[1.85] whitespace-pre-line">
                {longDescription}
              </p>
            </div>
          )}

          {galleryExtras.length > 0 && (
            <div className="mt-12 pt-8 border-t border-rule">
              <h2 className="font-display text-lg font-bold text-ink mb-4">
                {t('Ekran Görüntüleri & Galeri', 'Screenshots & Gallery')}
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {galleryExtras.map((imgUrl, idx) => {
                  const globalIdx = allImages.indexOf(imgUrl)
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setLightboxIdx(globalIdx >= 0 ? globalIdx : 0)}
                      className="group relative rounded-xl overflow-hidden border border-rule bg-card aspect-[16/10] hover:border-orange-500/45 transition-all"
                    >
                      <img
                        src={imgUrl}
                        alt={`${title} #${idx + 2}`}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute bottom-2 right-2 rounded-md bg-black/70 text-white p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ZoomIn className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </article>
      </main>
      <Footer />

      {/* Fullscreen Lightbox */}
      {lightboxIdx !== null && allImages[lightboxIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Kapat"
            className="absolute top-5 right-5 p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {allImages.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Önceki"
                onClick={(e) => {
                  e.stopPropagation()
                  setLightboxIdx((i) =>
                    i === null ? 0 : (i - 1 + allImages.length) % allImages.length
                  )
                }}
                className="absolute left-4 sm:left-6 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Sonraki"
                onClick={(e) => {
                  e.stopPropagation()
                  setLightboxIdx((i) => (i === null ? 0 : (i + 1) % allImages.length))
                }}
                className="absolute right-4 sm:right-6 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            className="max-w-5xl max-h-[85vh] flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={allImages[lightboxIdx]}
              alt={`${title} (${lightboxIdx + 1}/${allImages.length})`}
              className="max-w-full max-h-[80vh] object-contain rounded-xl border border-white/15"
            />
            {allImages.length > 1 && (
              <span className="font-mono text-xs text-zinc-400">
                {lightboxIdx + 1} / {allImages.length}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
