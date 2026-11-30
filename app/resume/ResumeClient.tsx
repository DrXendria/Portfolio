'use client'
import { Download, ExternalLink, Github, Globe, Linkedin, Mail, MapPin, Printer } from 'lucide-react'
import Navbar from '@/components/sections/Navbar'
import Footer from '@/components/sections/Footer'
import Button from '@/components/ui/Button'
import { useLocale } from '@/app/providers'
import { formatTimezoneLocation } from '@/lib/utils'
import type {
  Project,
  SiteConfig,
  Skill,
  SkillCategory,
  TimelineItem,
} from '@/lib/supabase'

type Props = {
  config: SiteConfig
  projects: Project[]
  categories: SkillCategory[]
  skills: Skill[]
  timeline: TimelineItem[]
}

export default function ResumeClient({
  config,
  projects,
  categories,
  skills,
  timeline,
}: Props) {
  const { locale } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const fullName = `${config.hero_name || 'Emir'} ${config.hero_surname || 'Cica'}`.trim()
  const role =
    locale === 'en'
      ? config.hero_title_en || config.hero_title || 'Cybersecurity & Backend Developer'
      : config.hero_title || 'Siber Güvenlik & Backend Geliştirici'

  const summary =
    locale === 'en'
      ? config.about_text_en || config.about_text
      : config.about_text

  const location =
    (locale === 'en'
      ? config.hero_location_en?.trim() || config.hero_location?.trim()
      : config.hero_location?.trim()) ||
    formatTimezoneLocation(config.hero_timezone || 'Europe/Istanbul', locale)

  const education = timeline.filter((i) => i.type === 'education')
  const experience = timeline.filter((i) => i.type === 'experience')
  const certs = timeline.filter((i) => i.type === 'certificate' || i.type === 'award')
  const sortedCategories = [...categories].sort((a, b) => a.order_index - b.order_index)

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <div className="print:hidden">
        <Navbar />
      </div>

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-10 sm:py-14 print:p-0 print:max-w-none">
        {/* Top action bar (hidden in print) */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">
              {t('Canlı Özgeçmiş', 'Live Resume')}
            </p>
            <p className="text-xs text-ink-secondary mt-0.5">
              {t(
                'Sitedeki güncel verilerinden otomatik oluşturulur.',
                'Generated automatically from live portfolio data.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {config.cv_url && (
              <a
                href={config.cv_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rule-strong bg-card text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                {t('Yüklü PDF', 'Uploaded PDF')}
              </a>
            )}
            <Button size="md" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              {t('PDF Olarak Kaydet / Yazdır', 'Print / Save as PDF')}
            </Button>
          </div>
        </div>

        {/* Printable A4-friendly Resume Sheet */}
        <div className="resume-sheet card-elevated rounded-2xl p-7 sm:p-11 space-y-8 print:shadow-none print:border-0 print:rounded-none print:p-0">
          {/* Header */}
          <header className="pb-6 border-b border-rule flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
                {fullName}
              </h1>
              <p className="text-base font-semibold text-accent mt-1">{role}</p>
            </div>

            <div className="flex flex-wrap sm:flex-col sm:items-end gap-x-4 gap-y-1 text-xs font-mono text-ink-secondary">
              {location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                  {location}
                </span>
              )}
              {config.contact_email && (
                <a
                  href={`mailto:${config.contact_email}`}
                  className="inline-flex items-center gap-1.5 hover:text-accent"
                >
                  <Mail className="w-3.5 h-3.5 text-ink-muted" />
                  {config.contact_email}
                </a>
              )}
              {config.contact_github && (
                <a
                  href={config.contact_github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-accent"
                >
                  <Github className="w-3.5 h-3.5 text-ink-muted" />
                  {config.contact_github.replace(/^https?:\/\//, '')}
                </a>
              )}
              {config.contact_linkedin && (
                <a
                  href={config.contact_linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-accent"
                >
                  <Linkedin className="w-3.5 h-3.5 text-ink-muted" />
                  {config.contact_linkedin.replace(/^https?:\/\//, '')}
                </a>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-ink-muted" />
                emircica.vercel.app
              </span>
            </div>
          </header>

          {/* Summary */}
          {summary && (
            <section className="space-y-2">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-accent">
                {t('Özet', 'Summary')}
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed">{summary}</p>
            </section>
          )}

          {/* Experience */}
          {experience.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-accent">
                {t('Deneyim', 'Experience')}
              </h2>
              <div className="space-y-4">
                {experience.map((item) => (
                  <div key={item.id} className="break-inside-avoid">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display font-bold text-base text-ink">
                        {locale === 'en' ? item.title_en || item.title : item.title}
                      </h3>
                      <span className="font-mono text-xs text-ink-muted">{item.period}</span>
                    </div>
                    {item.organization && (
                      <p className="text-xs font-medium text-ink-secondary">{item.organization}</p>
                    )}
                    {(locale === 'en' ? item.description_en || item.description : item.description) && (
                      <p className="text-sm text-ink-secondary leading-relaxed mt-1.5 whitespace-pre-line">
                        {locale === 'en'
                          ? item.description_en || item.description
                          : item.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Education */}
          {education.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-accent">
                {t('Eğitim', 'Education')}
              </h2>
              <div className="space-y-4">
                {education.map((item) => (
                  <div key={item.id} className="break-inside-avoid">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display font-bold text-base text-ink">
                        {locale === 'en' ? item.title_en || item.title : item.title}
                      </h3>
                      <span className="font-mono text-xs text-ink-muted">{item.period}</span>
                    </div>
                    {item.organization && (
                      <p className="text-xs font-medium text-ink-secondary">{item.organization}</p>
                    )}
                    {(locale === 'en' ? item.description_en || item.description : item.description) && (
                      <p className="text-sm text-ink-secondary leading-relaxed mt-1.5">
                        {locale === 'en'
                          ? item.description_en || item.description
                          : item.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Technical Skills */}
          {sortedCategories.length > 0 && (
            <section className="space-y-3 break-inside-avoid">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-accent">
                {t('Teknik Yetenekler', 'Technical Skills')}
              </h2>
              <div className="space-y-2 text-sm">
                {sortedCategories.map((cat) => {
                  const catSkills = skills
                    .filter((s) => s.category_id === cat.id)
                    .sort((a, b) => a.order_index - b.order_index)
                  if (catSkills.length === 0) return null
                  return (
                    <div key={cat.id} className="flex flex-col sm:flex-row sm:gap-3">
                      <span className="font-semibold text-ink sm:w-40 shrink-0">
                        {locale === 'en' ? cat.name_en || cat.name : cat.name}:
                      </span>
                      <span className="text-ink-secondary">
                        {catSkills
                          .map((s) => (locale === 'en' ? s.name_en || s.name : s.name))
                          .join(', ')}
                      </span>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Selected Projects */}
          {projects.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-accent">
                {t('Öne Çıkan Projeler', 'Selected Projects')}
              </h2>
              <div className="space-y-4">
                {projects.slice(0, 6).map((p) => {
                  const title = locale === 'en' ? p.title_en || p.title : p.title
                  const desc =
                    locale === 'en' ? p.description_en || p.description : p.description
                  return (
                    <div key={p.id} className="break-inside-avoid">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display font-bold text-base text-ink">{title}</h3>
                        <div className="flex items-center gap-3 font-mono text-[11px] text-ink-muted">
                          {p.live_url && (
                            <a
                              href={p.live_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 hover:text-accent"
                            >
                              Live <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {p.github_url && (
                            <a
                              href={p.github_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 hover:text-accent"
                            >
                              GitHub <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                      {p.tech_stack && p.tech_stack.length > 0 && (
                        <p className="font-mono text-[11px] text-ink-muted mt-0.5">
                          {p.tech_stack.join(' · ')}
                        </p>
                      )}
                      {desc && (
                        <p className="text-sm text-ink-secondary leading-relaxed mt-1">{desc}</p>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Certificates & Awards */}
          {certs.length > 0 && (
            <section className="space-y-3 break-inside-avoid">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-accent">
                {t('Sertifikalar & Başarılar', 'Certifications & Awards')}
              </h2>
              <ul className="space-y-2 text-sm">
                {certs.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-ink font-medium">
                      {locale === 'en' ? c.title_en || c.title : c.title}
                      {c.organization && (
                        <span className="text-ink-secondary font-normal"> — {c.organization}</span>
                      )}
                    </span>
                    {c.period && <span className="font-mono text-xs text-ink-muted">{c.period}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>

      <div className="print:hidden">
        <Footer name={fullName} />
      </div>
    </div>
  )
}
