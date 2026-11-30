'use client'
import type { CSSProperties } from 'react'
import SectionHeader from '@/components/ui/SectionHeader'
import { useLocale } from '@/app/providers'
import { getCategoryColors } from '@/lib/neon-palette'
import type { Skill, SkillCategory } from '@/lib/supabase'

type Props = {
  categories: SkillCategory[]
  skills: Skill[]
  showAllLink?: boolean
}

export default function SkillsSection({
  categories,
  skills,
  showAllLink = false,
}: Props) {
  const { locale } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const sortedCategories = [...categories].sort((a, b) => a.order_index - b.order_index)

  return (
    <section className="max-w-5xl mx-auto px-6 py-20 border-t border-rule">
      <SectionHeader
        index={t('Yetenekler', 'Skills')}
        title={t('Kullandığım Teknolojiler', 'Tools & Technologies')}
        tone="emerald"
        actionHref={showAllLink ? '/skills' : undefined}
        actionLabel={showAllLink ? t('Tüm Yetenekler', 'All Skills') : undefined}
      />

      {sortedCategories.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedCategories.map((cat, idx) => {
            const catSkills = skills
              .filter((s) => s.category_id === cat.id)
              .sort((a, b) => a.order_index - b.order_index)
            const [colorA, colorB] = getCategoryColors(idx)
            const style = {
              '--cat-a': colorA,
              '--cat-b': colorB,
            } as CSSProperties

            return (
              <div
                key={cat.id}
                style={style}
                className="card-elevated skill-card rounded-2xl overflow-hidden"
              >
                <div
                  className="h-1 w-full"
                  style={{
                    background: `linear-gradient(90deg, ${colorA}, ${colorB})`,
                  }}
                />
                <div className="p-6">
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
                        return (
                          <span
                            key={s.id}
                            className="skill-chip rounded-lg px-3 py-1.5 text-xs font-medium border bg-elevated/70 text-ink-secondary border-rule cursor-default"
                          >
                            {label}
                          </span>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-ink-muted">
                      {t('Henüz eklenmedi.', 'None listed yet.')}
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card-elevated rounded-2xl py-14 text-center">
          <p className="text-sm text-ink-muted">
            {t('Henüz yetenek eklenmedi.', 'No skills listed yet.')}
          </p>
        </div>
      )}
    </section>
  )
}
