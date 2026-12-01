'use client'
import { Award, Briefcase, ExternalLink, GraduationCap, ShieldCheck } from 'lucide-react'
import SectionHeader from '@/components/ui/SectionHeader'
import { useLocale } from '@/app/providers'
import type { TimelineItem, TimelineType } from '@/lib/supabase'

const typeMeta: Record<
  TimelineType,
  {
    icon: React.ComponentType<{ className?: string }>
    tr: string
    en: string
    badge: string
    dot: string
  }
> = {
  education: {
    icon: GraduationCap,
    tr: 'Eğitim',
    en: 'Education',
    badge: 'bg-orange-500/12 text-orange-600 dark:text-orange-300 border-orange-500/30',
    dot: 'bg-orange-500 shadow-[0_0_10px_rgba(255,90,0,0.85)]',
  },
  experience: {
    icon: Briefcase,
    tr: 'Deneyim',
    en: 'Experience',
    badge: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    dot: 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.85)]',
  },
  certificate: {
    icon: ShieldCheck,
    tr: 'Sertifika',
    en: 'Certificate',
    badge: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.85)]',
  },
  award: {
    icon: Award,
    tr: 'Ödül / Başarı',
    en: 'Award',
    badge: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/30',
    dot: 'bg-violet-500 shadow-[0_0_10px_rgba(168,85,247,0.85)]',
  },
}

export default function TimelineSection({ items }: { items: TimelineItem[] }) {
  const { locale } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  if (!items || items.length === 0) return null

  return (
    <section id="timeline" className="max-w-5xl mx-auto px-6 py-20 border-t border-rule scroll-mt-20">
      <SectionHeader
        index={t('Yolculuk', 'Journey')}
        title={t('Eğitim, Deneyim & Sertifikalar', 'Education, Experience & Certifications')}
        tone="cyan"
      />

      <div className="relative pl-6 sm:pl-8 space-y-6 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gradient-to-b before:from-orange-500/60 before:via-cyan-400/50 before:to-violet-500/50">
        {items.map((item) => {
          const meta = typeMeta[item.type] || typeMeta.education
          const Icon = meta.icon
          const title = locale === 'en' ? item.title_en || item.title : item.title
          const org =
            locale === 'en' ? item.organization_en || item.organization : item.organization
          const desc =
            locale === 'en' ? item.description_en || item.description : item.description

          return (
            <div key={item.id} className="relative">
              <span
                className={`absolute -left-6 sm:-left-8 top-6 w-4 h-4 rounded-full border-2 border-paper ${meta.dot}`}
              />

              <div className="card-elevated card-neon rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span
                    className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium px-2.5 py-0.5 rounded-md border ${meta.badge}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {locale === 'en' ? meta.en : meta.tr}
                  </span>
                  {item.period && (
                    <span className="font-mono text-xs text-ink-muted">{item.period}</span>
                  )}
                </div>

                <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
                {org && (
                  <p className="text-sm font-medium text-accent mt-0.5">{org}</p>
                )}

                {desc && (
                  <p className="text-sm text-ink-secondary leading-relaxed mt-3 whitespace-pre-line">
                    {desc}
                  </p>
                )}

                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-xs text-cyan-600 dark:text-cyan-400 hover:underline mt-4"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {t('Belgeyi / Bağlantıyı Gör', 'View Credential')}
                  </a>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
