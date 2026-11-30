'use client'
import { Download, FileText } from 'lucide-react'
import SectionHeader from '@/components/ui/SectionHeader'
import Button from '@/components/ui/Button'
import { useLocale } from '@/app/providers'
import type { SiteConfig } from '@/lib/supabase'

type Props = {
  config: SiteConfig
  showAllLink?: boolean
}

export default function AboutSection({ config, showAllLink = false }: Props) {
  const { locale } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const aboutHtml =
    locale === 'en'
      ? config.about_text_en || config.about_text || 'No biography added yet.'
      : config.about_text || 'Hakkımda bilgisi henüz eklenmedi.'

  const stats = [
    config.stat_projects && config.stat_projects !== '0'
      ? {
          value: config.stat_projects,
          label: t('Proje', 'Projects'),
          color: 'text-orange-500 drop-shadow-[0_0_12px_rgba(255,90,0,0.4)]',
        }
      : null,
    config.stat_years && config.stat_years !== '0'
      ? {
          value: config.stat_years,
          label: t('Yıl Deneyim', 'Years Exp.'),
          color: 'text-cyan-500 dark:text-cyan-400 drop-shadow-[0_0_12px_rgba(0,184,230,0.4)]',
        }
      : null,
    config.stat_clients && config.stat_clients !== '0'
      ? {
          value: config.stat_clients,
          label: t('İş Birliği', 'Collaborations'),
          color: 'text-amber-500 dark:text-amber-400 drop-shadow-[0_0_12px_rgba(245,158,11,0.4)]',
        }
      : null,
  ].filter(Boolean) as { value: string; label: string; color: string }[]

  return (
    <section className="max-w-5xl mx-auto px-6 py-20 border-t border-rule">
      <SectionHeader
        index={t('Hakkımda', 'About')}
        title={t('Kısaca Ben', 'A Bit About Me')}
        tone="orange"
        actionHref={showAllLink ? '/about' : '/resume'}
        actionLabel={
          showAllLink ? t('Devamını Oku', 'Read More') : t('Özgeçmiş / CV', 'Resume / CV')
        }
      />

      <div className="grid md:grid-cols-12 gap-6 items-stretch">
        <div
          className={`${
            stats.length > 0 ? 'md:col-span-8' : 'md:col-span-12'
          } card-elevated card-neon rounded-2xl p-7 sm:p-8 flex items-center`}
        >
          <div
            className="prose-content text-[15.5px]"
            dangerouslySetInnerHTML={{ __html: aboutHtml }}
          />
        </div>

        {stats.length > 0 && (
          <div className="md:col-span-4 card-elevated card-neon rounded-2xl p-6 flex flex-col justify-center gap-5">
            {stats.map((s) => (
              <div
                key={s.label}
                className="flex items-baseline justify-between border-b border-rule pb-4 last:border-0 last:pb-0"
              >
                <span className="text-sm text-ink-secondary">{s.label}</span>
                <span className={`font-display text-2xl font-extrabold ${s.color}`}>
                  {s.value}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {!showAllLink && (
        <div className="mt-6 card-elevated card-neon rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-accent" />
            </div>
            <div>
              <p className="font-display font-bold text-ink text-sm sm:text-base">
                {t('Özgeçmiş (CV)', 'Curriculum Vitae (Resume)')}
              </p>
              <p className="text-xs sm:text-sm text-ink-muted">
                {t(
                  'Güncel özgeçmişimi tarayıcıda görüntüleyebilir veya PDF olarak indirebilirsin.',
                  'View my latest resume in the browser or download it as a PDF.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button href="/resume" size="sm">
              <FileText className="w-3.5 h-3.5" />
              {t('Özgeçmişi Görüntüle', 'View Resume')}
            </Button>
            {config.cv_url && (
              <a
                href={config.cv_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rule bg-card hover:border-orange-500/45 text-xs sm:text-sm font-medium text-ink-secondary hover:text-accent transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                {t('PDF İndir', 'Download PDF')}
              </a>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
