'use client'
import type { CSSProperties } from 'react'
import { Award, Clock, ExternalLink, Languages } from 'lucide-react'
import SectionHeader from '@/components/ui/SectionHeader'
import { useLocale } from '@/app/providers'
import { getCategoryColors } from '@/lib/neon-palette'
import type { CertStatus, SpokenLanguage, TimelineItem } from '@/lib/supabase'

type LevelMeta = {
  filled: number
  total: number
  badgeTr: string
  badgeEn: string
  tr: string
  en: string
}

const KNOWN_LEVELS: Record<string, LevelMeta> = {
  // General
  native: { filled: 6, total: 6, badgeTr: 'Ana Dil', badgeEn: 'Native', tr: 'Ana Dil', en: 'Native' },
  // CEFR
  c2: { filled: 6, total: 6, badgeTr: 'C2', badgeEn: 'C2', tr: 'Ustalık (CEFR C2)', en: 'Proficient (CEFR C2)' },
  c1: { filled: 5, total: 6, badgeTr: 'C1', badgeEn: 'C1', tr: 'İleri (CEFR C1)', en: 'Advanced (CEFR C1)' },
  b2: { filled: 4, total: 6, badgeTr: 'B2', badgeEn: 'B2', tr: 'Orta-Üstü (CEFR B2)', en: 'Upper-Intermediate (CEFR B2)' },
  b1: { filled: 3, total: 6, badgeTr: 'B1', badgeEn: 'B1', tr: 'Orta (CEFR B1)', en: 'Intermediate (CEFR B1)' },
  a2: { filled: 2, total: 6, badgeTr: 'A2', badgeEn: 'A2', tr: 'Temel-Üstü (CEFR A2)', en: 'Elementary (CEFR A2)' },
  a1: { filled: 1, total: 6, badgeTr: 'A1', badgeEn: 'A1', tr: 'Başlangıç (CEFR A1)', en: 'Beginner (CEFR A1)' },
  // Japanese JLPT (5 levels: N5 -> N1)
  'jlpt n1': { filled: 5, total: 5, badgeTr: 'JLPT N1', badgeEn: 'JLPT N1', tr: 'İleri (JLPT N1)', en: 'Advanced (JLPT N1)' },
  'jlpt n2': { filled: 4, total: 5, badgeTr: 'JLPT N2', badgeEn: 'JLPT N2', tr: 'Orta-Üstü (JLPT N2)', en: 'Upper-Intermediate (JLPT N2)' },
  'jlpt n3': { filled: 3, total: 5, badgeTr: 'JLPT N3', badgeEn: 'JLPT N3', tr: 'Orta (JLPT N3)', en: 'Intermediate (JLPT N3)' },
  'jlpt n4': { filled: 2, total: 5, badgeTr: 'JLPT N4', badgeEn: 'JLPT N4', tr: 'Temel (JLPT N4)', en: 'Elementary (JLPT N4)' },
  'jlpt n5': { filled: 1, total: 5, badgeTr: 'JLPT N5', badgeEn: 'JLPT N5', tr: 'Başlangıç (JLPT N5)', en: 'Beginner (JLPT N5)' },
  // Korean TOPIK (6 levels: 1 -> 6)
  'topik 6': { filled: 6, total: 6, badgeTr: 'TOPIK 6', badgeEn: 'TOPIK 6', tr: 'TOPIK II · İleri', en: 'TOPIK II · Advanced' },
  'topik 5': { filled: 5, total: 6, badgeTr: 'TOPIK 5', badgeEn: 'TOPIK 5', tr: 'TOPIK II · İleri', en: 'TOPIK II · Advanced' },
  'topik 4': { filled: 4, total: 6, badgeTr: 'TOPIK 4', badgeEn: 'TOPIK 4', tr: 'TOPIK II · Orta-Üstü', en: 'TOPIK II · Upper-Intermediate' },
  'topik 3': { filled: 3, total: 6, badgeTr: 'TOPIK 3', badgeEn: 'TOPIK 3', tr: 'TOPIK II · Orta', en: 'TOPIK II · Intermediate' },
  'topik 2': { filled: 2, total: 6, badgeTr: 'TOPIK 2', badgeEn: 'TOPIK 2', tr: 'TOPIK I · Temel', en: 'TOPIK I · Elementary' },
  'topik 1': { filled: 1, total: 6, badgeTr: 'TOPIK 1', badgeEn: 'TOPIK 1', tr: 'TOPIK I · Başlangıç', en: 'TOPIK I · Beginner' },
  // Chinese HSK (6 levels: 1 -> 6)
  'hsk 6': { filled: 6, total: 6, badgeTr: 'HSK 6', badgeEn: 'HSK 6', tr: 'HSK İleri', en: 'HSK Advanced' },
  'hsk 5': { filled: 5, total: 6, badgeTr: 'HSK 5', badgeEn: 'HSK 5', tr: 'HSK İleri', en: 'HSK Advanced' },
  'hsk 4': { filled: 4, total: 6, badgeTr: 'HSK 4', badgeEn: 'HSK 4', tr: 'HSK Orta-Üstü', en: 'HSK Upper-Intermediate' },
  'hsk 3': { filled: 3, total: 6, badgeTr: 'HSK 3', badgeEn: 'HSK 3', tr: 'HSK Orta', en: 'HSK Intermediate' },
  'hsk 2': { filled: 2, total: 6, badgeTr: 'HSK 2', badgeEn: 'HSK 2', tr: 'HSK Temel', en: 'HSK Elementary' },
  'hsk 1': { filled: 1, total: 6, badgeTr: 'HSK 1', badgeEn: 'HSK 1', tr: 'HSK Başlangıç', en: 'HSK Beginner' },
}

function getLevelMeta(rawLevel: string): LevelMeta {
  const cleaned = (rawLevel || '').trim()
  const key = cleaned.toLowerCase()
  if (KNOWN_LEVELS[key]) return KNOWN_LEVELS[key]

  return {
    filled: 0,
    total: 0,
    badgeTr: cleaned || '—',
    badgeEn: cleaned || '—',
    tr: '',
    en: '',
  }
}

export default function LanguagesSection({
  languages,
  certificates = [],
}: {
  languages: SpokenLanguage[]
  certificates?: TimelineItem[]
}) {
  const { locale } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  if (!languages || languages.length === 0) return null

  const sorted = [...languages].sort((a, b) => a.order_index - b.order_index)

  return (
    <section className="max-w-5xl mx-auto px-6 pb-20 pt-4">
      <SectionHeader
        index={t('Yabancı Diller', 'Languages')}
        title={t('Konuşulan Diller & Seviyeler', 'Spoken Languages & Proficiency')}
        tone="cyan"
      />

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {sorted.map((lang, idx) => {
          const [colorA, colorB] = getCategoryColors(idx + 3)
          const meta = getLevelMeta(lang.cefr)
          const label = locale === 'en' ? lang.name_en || lang.name : lang.name
          const subtitle = locale === 'en' ? meta.en : meta.tr
          const badgeLabel = locale === 'en' ? meta.badgeEn : meta.badgeTr

          const linked = lang.timeline_item_id
            ? certificates.find((c) => c.id === lang.timeline_item_id)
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

          const certName = (lang.cert_name || linkedTitle || '').trim()
          const certUrl = (lang.cert_url || linked?.url || '').trim()
          const certStatus: CertStatus = lang.status || (linked ? 'earned' : '')
          const hasCred = Boolean(certName || lang.cert_score || certUrl || certStatus)
          const isInProgress = certStatus === 'in_progress'

          const style = {
            '--cat-a': colorA,
            '--cat-b': colorB,
          } as CSSProperties

          return (
            <div
              key={lang.id}
              style={style}
              className="card-elevated skill-card rounded-2xl overflow-hidden flex flex-col"
            >
              <div
                className="h-1 w-full"
                style={{
                  background: `linear-gradient(90deg, ${colorA}, ${colorB})`,
                }}
              />

              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Languages className="w-4 h-4 shrink-0" style={{ color: colorA }} />
                      <h3 className="font-display font-bold text-lg text-ink truncate">
                        {label}
                      </h3>
                    </div>

                    <span
                      className="font-mono text-xs font-bold px-2.5 py-1 rounded-md border shrink-0"
                      style={{
                        color: colorA,
                        borderColor: `color-mix(in srgb, ${colorA} 40%, transparent)`,
                        background: `color-mix(in srgb, ${colorA} 12%, transparent)`,
                      }}
                    >
                      {badgeLabel}
                    </span>
                  </div>

                  {subtitle && <p className="text-xs text-ink-muted mt-1.5">{subtitle}</p>}

                  {meta.total > 0 && (
                    <div
                      className="grid gap-1.5 mt-4"
                      style={{ gridTemplateColumns: `repeat(${meta.total}, minmax(0, 1fr))` }}
                      aria-label={`${label}: ${meta.filled}/${meta.total}`}
                    >
                      {Array.from({ length: meta.total }).map((_, segIdx) => {
                        const active = segIdx < meta.filled
                        return (
                          <span
                            key={segIdx}
                            className={`h-1.5 rounded-full transition-all ${
                              active ? '' : 'bg-elevated border border-rule/60'
                            }`}
                            style={
                              active
                                ? {
                                    background: `linear-gradient(90deg, ${colorA}, ${colorB})`,
                                  }
                                : undefined
                            }
                          />
                        )
                      })}
                    </div>
                  )}
                </div>

                {hasCred && (
                  <div className="pt-4 border-t border-rule space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {certStatus && (
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded-full border ${
                            isInProgress
                              ? 'bg-amber-500/12 text-amber-600 dark:text-amber-300 border-amber-500/30'
                              : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                          }`}
                        >
                          {isInProgress ? (
                            <Clock className="w-3 h-3" />
                          ) : (
                            <Award className="w-3 h-3" />
                          )}
                          {isInProgress
                            ? t('Hazırlanıyor', 'In Progress')
                            : t('Sertifikalı', 'Certified')}
                        </span>
                      )}

                      {lang.cert_score && (
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-elevated border border-rule text-accent ml-auto">
                          {t('Puan', 'Score')}: {lang.cert_score}
                        </span>
                      )}
                    </div>

                    {certName && (
                      <p className="font-medium text-ink-secondary">{certName}</p>
                    )}

                    {(linkedOrg || linked?.period) && (
                      <p className="font-mono text-[11px] text-ink-muted">
                        {[linkedOrg, linked?.period].filter(Boolean).join(' · ')}
                      </p>
                    )}

                    {certUrl && (
                      <a
                        href={certUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-cyan-600 dark:text-cyan-400 hover:underline"
                      >
                        {t('Belgeyi Gör', 'View Certificate')}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
