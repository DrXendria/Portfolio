import { cn } from '@/lib/utils'
import Link from 'next/link'

type Props = {
  children: React.ReactNode
  variant?: 'primary' | 'accent' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  href?: string
  className?: string
  onClick?: () => void
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  href,
  className,
  ...rest
}: Props) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 active:scale-[0.98]'

  const sizes = {
    sm: 'px-3.5 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  }

  const variants = {
    primary: 'btn-neon',
    accent:
      'bg-orange-500/12 text-orange-600 dark:text-orange-400 border border-orange-500/35 hover:bg-orange-500/20 hover:shadow-[0_0_18px_-4px_var(--neon-orange)]',
    ghost:
      'bg-card text-ink-secondary border border-rule-strong hover:border-orange-500/50 hover:text-ink hover:shadow-[0_0_18px_-6px_var(--neon-orange)]',
    danger:
      'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30 hover:bg-rose-500/20',
  }

  const cls = cn(base, sizes[size], variants[variant], className)

  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    )
  }

  return (
    <button type={rest.type ?? 'button'} className={cls} {...rest}>
      {children}
    </button>
  )
}
