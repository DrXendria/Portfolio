'use client'
import type { CSSProperties } from 'react'
import SectionHeader from '@/components/ui/SectionHeader'
import { useLocale } from '@/app/providers'
import type { Skill, SkillCategory } from '@/lib/supabase'

type Props = {
  categories: SkillCategory[]
  skills: Skill[]
  showAllLink?: boolean
}

// 24 distinct neon color pairs ordered so neighboring cards always contrast strongly
const NEON_SPECTRUM: [string, string][] = [
  ['#ff5a00', '#ffb800'], // 1. Solar Orange -> Amber
  ['#00c8ff', '#2563eb'], // 2. Electric Cyan -> Blue
  ['#10b981', '#2dd4bf'], // 3. Neon Emerald -> Teal
  ['#a855f7', '#6366f1'], // 4. Vivid Violet -> Indigo
  ['#f43f5e', '#fb7185'], // 5. Neon Rose -> Pink
  ['#84cc16', '#22c55e'], // 6. Electric Lime -> Green
  ['#3b82f6', '#06b6d4'], // 7. Cobalt -> Sky
  ['#ec4899', '#d946ef'], // 8. Hot Magenta -> Fuchsia
  ['#f59e0b', '#f97316'], // 9. Solar Gold -> Tangerine
  ['#14b8a6', '#0ea5e9'], // 10. Turquoise -> Azure
  ['#ef4444', '#f97316'], // 11. Crimson -> Flame
  ['#8b5cf6', '#ec4899'], // 12. Electric Purple -> Orchid
  ['#06b6d4', '#10b981'], // 13. Aqua -> Mint
  ['#eab308', '#84cc16'], // 14. Neon Yellow -> Chartreuse
  ['#6366f1', '#38bdf8'], // 15. Periwinkle -> Ice Blue
  ['#d946ef', '#f43f5e'], // 16. Neon Fuchsia -> Ruby
  ['#22c55e', '#06b6d4'], // 17. Matrix Mint -> Cyan
  ['#fb923c', '#f43f5e'], // 18. Coral Sunset -> Rose
  ['#0ea5e9', '#8b5cf6'], // 19. Cerulean -> Violet
  ['#c026d3', '#6366f1'], // 20. Deep Fuchsia -> Indigo
  ['#2dd4bf', '#84cc16'], // 21. Seafoam -> Lime
  ['#f97316', '#ec4899'], // 22. Tangerine -> Hot Pink
  ['#38bdf8', '#2dd4bf'], // 23. Sky Glow -> Teal
  ['#a3e635', '#f59e0b'], // 24. Acid Lime -> Gold
]

function getCategoryColors(index: number): [string, string] {
  if (index < NEON_SPECTRUM.length) return NEON_SPECTRUM[index]
  // Golden-angle HSL fallback for 25+ categories so colors never repeat
  const hueA = Math.round((index * 137.508) % 360)
  const hueB = (hueA + 38) % 360
  return [`hsl(${hueA}, 90%, 56%)`, `hsl(${hueB}, 90%, 58%)`]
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
