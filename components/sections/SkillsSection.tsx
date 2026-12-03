'use client'
import { useMemo, useState, type CSSProperties } from 'react'
import { BadgeCheck, Clock, ExternalLink, Search, X } from 'lucide-react'
import SectionHeader from '@/components/ui/SectionHeader'
import { useLocale } from '@/app/providers'
import { getCategoryColors } from '@/lib/neon-palette'
import type { CertStatus, Skill, SkillCategory, TimelineItem } from '@/lib/supabase'

type Props = {
  categories: SkillCategory[]
  skills: Skill[]
  certificates?: TimelineItem[]
  showAllLink?: boolean
  enableSearch?: boolean
}

type ResolvedCert = {
  name: string
  org: string
  period: string
  score: string
  url: string
  status: CertStatus
}

function resolveSkillCert(
  skill: Skill,
  certificates: TimelineItem[],
  locale: 'tr' | 'en'
): ResolvedCert | null {
  const linked = skill.timeline_item_id
    ? certificates.find((c) => c.id === skill.timeline_item_id)
    : undefined

  const linkedTitle = linked
    ? locale === 'en'
      ? linked.title_en || linked.title
      : linked.title
    : ''
  const linkedOrg = linked
    ? locale === 'en'
      ? linked.organization_en || linked.organization || ''
      : linked.organization || ''
    : ''

  const name = (skill.cert_name || linkedTitle || '').trim()
  const score = (skill.cert_score || '').trim()
  const url = (skill.cert_url || linked?.url || '').trim()
  const status: CertStatus = skill.cert_status || (linked ? 'earned' : '')

  if (!name && !score && !url && !status) return null

  return {
    name,
    org: linkedOrg,
    period: linked?.period || '',
    score,
    url,
    status: status || 'earned',
  }
}

export default function SkillsSection({
  categories,
  skills,
  certificates = [],
  showAllLink = false,
  enableSearch = false,
}: Props) {
  const { locale } = useLocale()
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [certFilter, setCertFilter] = useState<'all' | 'earned' | 'in_progress'>('all')
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const sortedCategories = [...categories].sort((a, b) => a.order_index - b.order_index)

  const hasAnyCert = skills.some((s) => resolveSkillCert(s, certificates, locale) !== null)
  const isFiltering = enableSearch && (searchQuery.trim().length > 0 || certFilter !== 'all')

  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return sortedCategories
      .map((cat, idx) => {
        const catName = (locale === 'en' ? cat.name_en || cat.name : cat.name).toLowerCase()
        const baseSkills = skills
          .filter((s) => s.category_id === cat.id)
          .sort((a, b) => a.order_index - b.order_index)

        const filteredSkills = enableSearch
          ? baseSkills.filter((s) => {
              const cert = resolveSkillCert(s, certificates, locale)
              if (certFilter !== 'all') {
                if (!cert || cert.status !== certFilter) return false
              }
              if (!q) return true
              const label = (locale === 'en' ? s.name_en || s.name : s.name).toLowerCase()
              const certName = (cert?.name || '').toLowerCase()
              return label.includes(q) || catName.includes(q) || certName.includes(q)
            })
          : baseSkills

        return { cat, idx, catSkills: filteredSkills }
      })
      .filter((entry) => !isFiltering || entry.catSkills.length > 0)
  }, [sortedCategories, skills, certificates, locale, enableSearch, searchQuery, certFilter, isFiltering])

  return (
    <section className="max-w-5xl mx-auto px-6 py-20 border-t border-rule">
      <SectionHeader
        index={t('Yetenekler', 'Skills')}
        title={t('Kullandığım Teknolojiler', 'Tools & Technologies')}
        tone="emerald"
        actionHref={showAllLink ? '/skills' : undefined}
        actionLabel={showAllLink ? t('Tüm Yetenekler', 'All Skills') : undefined}
      />

      {hasAnyCert && (
        <div className="flex flex-wrap items-center gap-4 -mt-4 mb-7 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <BadgeCheck className="w-3.5 h-3.5 text-emerald-500" />
            {t('Sertifikalı', 'Certified')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            {t('Hazırlanıyor', 'In Progress')}
          </span>
          <span className="font-mono text-[11px] opacity-75">
            · {t('Detay için rozetli yeteneğe tıkla', 'Click a badged skill for details')}
          </span>
        </div>
      )}

      {enableSearch && sortedCategories.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 -mt-2 mb-7">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                'Yetenek veya sertifika ara...',
                'Search skills or certificates...'
              )}
              className="w-full rounded-xl bg-card border border-rule-strong pl-10 pr-4 py-2 text-sm text-ink placeholder:text-ink-muted outline-none focus:border-accent"
            />
          </div>

          {hasAnyCert && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: t('Tümü', 'All') },
                  { id: 'earned', label: t('Sertifikalı', 'Certified') },
                  { id: 'in_progress', label: t('Hazırlanıyor', 'In Progress') },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setCertFilter(pill.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    certFilter === pill.id
                      ? 'btn-neon border-transparent'
                      : 'bg-card text-ink-secondary border-rule hover:border-emerald-500/40'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {visibleEntries.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleEntries.map(({ cat, idx, catSkills }) => {
            const [colorA, colorB] = getCategoryColors(idx)
            const style = {
              '--cat-a': colorA,
              '--cat-b': colorB,
            } as CSSProperties

            const activeSkill = catSkills.find((s) => s.id === selectedSkillId) || null
            const activeCert = activeSkill
              ? resolveSkillCert(activeSkill, certificates, locale)
              : null

            return (
              <div
                key={cat.id}
                style={style}
                className="card-elevated skill-card rounded-2xl overflow-hidden flex flex-col"
              >
                <div
                  className="h-1 w-full"
                  style={{
                    background: `linear-gradient(90deg, ${colorA}, ${colorB})`,
                  }}
                />
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5 mb-5">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: colorA,
                          boxShadow: `0 0 10px ${colorA}`,
                        }}
                      />
                      <h3 className="font-display font-bold text-base text-ink">
                        {locale === 'en' ? cat.name_en || cat.name : cat.name}
                      </h3>
                    </div>

                    {catSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {catSkills.map((s) => {
                          const label = locale === 'en' ? s.name_en || s.name : s.name
                          const cert = resolveSkillCert(s, certificates, locale)
                          const isSelected = selectedSkillId === s.id

                          if (!cert) {
                            return (
                              <span
                                key={s.id}
                                className="skill-chip rounded-lg px-3 py-1.5 text-xs font-medium border bg-elevated/70 text-ink-secondary border-rule cursor-default"
                              >
                                {label}
                              </span>
                            )
                          }

                          const isInProgress = cert.status === 'in_progress'

                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() =>
                                setSelectedSkillId((prev) => (prev === s.id ? null : s.id))
                              }
                              aria-expanded={isSelected}
                              title={cert.name || t('Sertifika detayı', 'Credential details')}
                              className={`skill-chip rounded-lg px-3 py-1.5 text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                                isSelected
                                  ? 'bg-accent-soft text-accent border-accent/60 ring-1 ring-accent/40'
                                  : 'bg-elevated/70 text-ink-secondary border-rule'
                              }`}
                            >
                              {isInProgress ? (
                                <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              ) : (
                                <BadgeCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              )}
                              <span>{label}</span>
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-ink-muted">
                        {t('Henüz eklenmedi.', 'None listed yet.')}
                      </p>
                    )}
                  </div>

                  {activeSkill && activeCert && (
                    <div className="rounded-xl border border-rule bg-elevated/75 p-3.5 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="font-semibold text-ink">
                            {locale === 'en'
                              ? activeSkill.name_en || activeSkill.name
                              : activeSkill.name}
                          </span>
                          <span
                            className={`font-mono text-[10px] px-2 py-0.5 rounded-full border ${
                              activeCert.status === 'in_progress'
                                ? 'bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-500/30'
                                : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                            }`}
                          >
                            {activeCert.status === 'in_progress'
                              ? t('Hazırlanıyor', 'In Progress')
                              : t('Sertifikalı', 'Certified')}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedSkillId(null)}
                          aria-label={t('Kapat', 'Close')}
                          className="p-0.5 text-ink-muted hover:text-ink shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {activeCert.name && (
                        <p className="font-medium text-ink-secondary leading-snug">
                          {activeCert.name}
                        </p>
                      )}

                      {(activeCert.org || activeCert.period) && (
                        <p className="font-mono text-[11px] text-ink-muted">
                          {[activeCert.org, activeCert.period].filter(Boolean).join(' · ')}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        {activeCert.score && (
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-card border border-rule text-accent">
                            {t('Puan', 'Score')}: {activeCert.score}
                          </span>
                        )}
                        {activeCert.url && (
                          <a
                            href={activeCert.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-cyan-600 dark:text-cyan-400 hover:underline ml-auto"
                          >
                            {t('Belgeyi Gör', 'View Credential')}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card-elevated rounded-2xl py-14 text-center">
          <p className="text-sm text-ink-muted">
            {isFiltering
              ? t('Aramana uygun yetenek bulunamadı.', 'No matching skills found.')
              : t('Henüz yetenek eklenmedi.', 'No skills listed yet.')}
          </p>
        </div>
      )}
    </section>
  )
}
