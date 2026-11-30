import { useId } from 'react'
import { cn } from '@/lib/utils'

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  error?: string
}

export default function Input({ label, error, className, id, ...rest }: Props) {
  const generatedId = useId()
  const inputId = id || generatedId

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'w-full rounded-md bg-card border border-rule-strong text-ink px-3.5 py-2.5 text-sm outline-none transition-colors duration-150',
          'placeholder:text-ink-muted/70 hover:border-ink/40 focus:border-accent',
          error && 'border-red-500/70 focus:border-red-500',
          className
        )}
        {...rest}
      />
      {error && <span className="font-mono text-xs text-red-500">{error}</span>}
    </div>
  )
}
