'use client'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Check, Link2, Share2 } from 'lucide-react'
import { useLocale } from '@/app/providers'

type Props = {
  title: string
  path: string
}

export default function ShareButtons({ title, path }: Props) {
  const { locale } = useLocale()
  const [copied, setCopied] = useState(false)
  const [fullUrl, setFullUrl] = useState('')
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  useEffect(() => {
    setFullUrl(`${window.location.origin}${path}`)
  }, [path])

  const getUrl = () => fullUrl || (typeof window !== 'undefined' ? window.location.href : path)

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(getUrl())
      setCopied(true)
      toast.success(t('Bağlantı kopyalandı', 'Link copied'))
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error(t('Kopyalanamadı', 'Could not copy link'))
    }
  }

  const encodedUrl = encodeURIComponent(fullUrl || path)
  const encodedTitle = encodeURIComponent(title)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink-muted">
        <Share2 className="w-3.5 h-3.5 text-accent" />
        {t('Paylaş', 'Share')}
      </span>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={copyLink}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rule bg-card hover:border-orange-500/45 text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-500" />
          ) : (
            <Link2 className="w-3.5 h-3.5 text-accent" />
          )}
          {copied ? t('Kopyalandı', 'Copied') : t('Linki Kopyala', 'Copy Link')}
        </button>

        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rule bg-card hover:border-cyan-500/45 text-xs font-medium text-ink-secondary hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
        >
          LinkedIn
        </a>

        <a
          href={`https://x.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rule bg-card hover:border-rule-strong text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
        >
          X
        </a>
      </div>
    </div>
  )
}
