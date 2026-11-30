import type { CSSProperties } from 'react'

// 24 distinct neon color pairs ordered so neighboring items always contrast strongly
export const NEON_SPECTRUM: [string, string][] = [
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

export function getCategoryColors(index: number): [string, string] {
  if (index < NEON_SPECTRUM.length) return NEON_SPECTRUM[index]
  // Golden-angle HSL fallback for 25+ items so colors never repeat
  const hueA = Math.round((index * 137.508) % 360)
  const hueB = (hueA + 38) % 360
  return [`hsl(${hueA}, 90%, 56%)`, `hsl(${hueB}, 90%, 58%)`]
}

export function getTagChipStyle(index: number): CSSProperties {
  const [colorA] = getCategoryColors(index)
  return { '--tag-c': colorA } as CSSProperties
}
