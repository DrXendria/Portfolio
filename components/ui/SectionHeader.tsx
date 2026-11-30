import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

type BadgeTone = 'orange' | 'cyan' | 'violet' | 'emerald' | 'rose'

const toneConfig: Record<BadgeTone, { dot: string; link: string }> = {
  orange: {
    dot: 'bg-orange-500 shadow-[0_0_10px_rgba(255,90,0,0.85)]',
    link: 'text-orange-600 dark:text-orange-400',
  },
  cyan: {
    dot: 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.85)]',
    link: 'text-cyan-600 dark:text-cyan-400',
  },
  violet: {
    dot: 'bg-violet-500 shadow-[0_0_10px_rgba(168,85,247,0.85)]',
    link: 'text-violet-600 dark:text-violet-400',
  },
  emerald: {
    dot: 'bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.85)]',
    link: 'text-emerald-600 dark:text-emerald-400',
  },
  rose: {
    dot: 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.85)]',
    link: 'text-rose-600 dark:text-rose-400',
  },
}

type Props = {
  index: string
  title: string
  subtitle?: string
  actionHref?: string
  actionLabel?: string
  tone?: BadgeTone
}

export default function SectionHeader({
  index,
  title,
  subtitle,
  actionHref,
  actionLabel,
  tone = 'orange',
}: Props) {
  const styles = toneConfig[tone]

  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
      <div>
        <div className="inline-flex items-center gap-2.5 mb-2.5">
          <span className={`w-2 h-2 rounded-full ${styles.dot}`} />
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
            {index}
          </span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm sm:text-base text-ink-secondary mt-2 max-w-xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className={`inline-flex items-center gap-1 text-sm font-medium hover:underline underline-offset-4 group shrink-0 ${styles.link}`}
        >
          {actionLabel}
          <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      )}
    </div>
  )
}
