'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/sections/Navbar'
import Footer from '@/components/sections/Footer'
import { useLocale, useTheme } from '@/app/providers'
import type {
  BlogPost,
  Project,
  SiteConfig,
  Skill,
  SkillCategory,
  TimelineItem,
} from '@/lib/supabase'

type Line = {
  text: string
  tone?: 'normal' | 'accent' | 'cyan' | 'muted' | 'error'
  href?: string
}

type Entry = {
  id: number
  command?: string
  isWelcome?: boolean
  lines: Line[]
}

type Props = {
  config: SiteConfig
  projects: Project[]
  posts: BlogPost[]
  categories: SkillCategory[]
  skills: Skill[]
  timeline: TimelineItem[]
}

const COMMANDS = [
  'help',
  'whoami',
  'about',
  'projects',
  'blog',
  'skills',
  'timeline',
  'contact',
  'resume',
  'cv',
  'theme',
  'lang',
  'clear',
]

function stripHtml(html?: string): string {
  if (!html) return ''
  return html
    .replace(/<\/(p|div|li|h[1-6]|br)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function getWelcomeLines(locale: 'tr' | 'en'): Line[] {
  if (locale === 'en') {
    return [
      {
        text: 'CICA Portfolio CLI v1.0 — Type "help" to see available commands.',
        tone: 'accent',
      },
      {
        text: 'Commands: help · whoami · about · projects · blog · skills · timeline · contact · resume · theme · lang · clear',
        tone: 'muted',
      },
    ]
  }
  return [
    {
      text: 'CICA Portfolio CLI v1.0 — Komutları görmek için "help" yaz.',
      tone: 'accent',
    },
    {
      text: 'Mevcut komutlar: help · whoami · about · projects · blog · skills · timeline · contact · resume · theme · lang · clear',
      tone: 'muted',
    },
  ]
}

export default function TerminalClient({
  config,
  projects,
  posts,
  categories,
  skills,
  timeline,
}: Props) {
  const router = useRouter()
  const { locale, setLocale } = useLocale()
  const { toggleTheme } = useTheme()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [histIdx, setHistIdx] = useState(-1)
  const [entries, setEntries] = useState<Entry[]>([
    {
      id: 0,
      isWelcome: true,
      lines: getWelcomeLines(locale),
    },
  ])
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const fullName = `${config.hero_name || 'Emir'} ${config.hero_surname || 'Cica'}`.trim()

  useEffect(() => {
    setEntries((prev) =>
      prev.map((e) => (e.isWelcome ? { ...e, lines: getWelcomeLines(locale) } : e))
    )
  }, [locale])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [entries])

  const runCommand = (raw: string) => {
    const trimmed = raw.trim()
    const [cmd, arg] = trimmed.toLowerCase().split(/\s+/)
    if (!cmd) return

    setHistory((h) => [trimmed, ...h].slice(0, 50))
    setHistIdx(-1)

    if (cmd === 'clear') {
      setEntries([])
      return
    }

    let lines: Line[] = []

    if (cmd === 'help') {
      lines = [
        { text: t('whoami     — Kısa profil bilgisi', 'whoami     — Short profile summary'), tone: 'normal' },
        { text: t('about      — Hakkımda özeti', 'about      — About me'), tone: 'normal' },
        { text: t('projects   — Projeleri listele', 'projects   — List projects'), tone: 'normal' },
        { text: t('blog       — Yayınlanmış yazıları listele', 'blog       — List published blog posts'), tone: 'normal' },
        { text: t('skills     — Teknolojiler & kategoriler', 'skills     — Technologies & categories'), tone: 'normal' },
        { text: t('timeline   — Eğitim, deneyim & sertifikalar', 'timeline   — Education, experience & awards'), tone: 'normal' },
        { text: t('contact    — İletişim bilgileri', 'contact    — Contact information'), tone: 'normal' },
        { text: t('resume     — Özgeçmiş (CV) sayfasını aç', 'resume     — Open resume (CV) page'), tone: 'normal' },
        { text: t('theme      — Açık / Koyu tema değiştir', 'theme      — Toggle light / dark theme'), tone: 'normal' },
        { text: t('lang       — Dil değiştir (TR / EN)', 'lang       — Switch language (TR / EN)'), tone: 'normal' },
        { text: t('clear      — Ekranı temizle', 'clear      — Clear terminal output'), tone: 'normal' },
      ]
    } else if (cmd === 'whoami') {
      const role =
        locale === 'en'
          ? config.hero_title_en || config.hero_title || 'Cybersecurity & Web Developer'
          : config.hero_title || 'Siber Güvenlik & Web Geliştirici'
      const desc = stripHtml(
        locale === 'en' ? config.hero_desc_en || config.hero_desc : config.hero_desc
      )
      lines = [
        { text: fullName, tone: 'accent' },
        { text: role, tone: 'cyan' },
        ...(desc ? [{ text: desc, tone: 'normal' as const }] : []),
      ]
    } else if (cmd === 'about') {
      const bio = stripHtml(
        locale === 'en' ? config.about_text_en || config.about_text : config.about_text
      )
      lines = [
        {
          text: bio || t('Henüz biyografi eklenmemiş.', 'No biography added yet.'),
          tone: 'normal',
        },
        { text: t('→ /about sayfasını aç', '→ Open /about page'), tone: 'cyan', href: '/about' },
      ]
    } else if (cmd === 'projects') {
      lines =
        projects.length > 0
          ? projects.map((p, idx) => {
              const title = locale === 'en' ? p.title_en || p.title : p.title
              return {
                text: `${String(idx + 1).padStart(2, '0')}. ${title}  [${(p.tech_stack || []).slice(0, 3).join(', ')}]`,
                tone: 'cyan' as const,
                href: `/projects/${p.slug || p.id}`,
              }
            })
          : [{ text: t('Henüz proje bulunmuyor.', 'No projects found yet.'), tone: 'muted' }]
    } else if (cmd === 'blog') {
      lines =
        posts.length > 0
          ? posts.map((p, idx) => {
              const title = locale === 'en' ? p.title_en || p.title : p.title
              return {
                text: `${String(idx + 1).padStart(2, '0')}. ${title}`,
                tone: 'cyan' as const,
                href: `/blog/${p.slug}`,
              }
            })
          : [
              {
                text: t('Henüz yayınlanmış yazı yok.', 'No published posts yet.'),
                tone: 'muted',
              },
            ]
    } else if (cmd === 'skills') {
      lines =
        categories.length > 0
          ? categories.map((cat) => {
              const catName = locale === 'en' ? cat.name_en || cat.name : cat.name
              const list = skills
                .filter((s) => s.category_id === cat.id)
                .map((s) => (locale === 'en' ? s.name_en || s.name : s.name))
                .join(', ')
              return {
                text: `${catName}: ${list || '—'}`,
                tone: 'normal' as const,
              }
            })
          : [{ text: t('Henüz yetenek eklenmedi.', 'No skills added yet.'), tone: 'muted' }]
    } else if (cmd === 'timeline') {
      lines =
        timeline.length > 0
          ? timeline.map((item) => {
              const title = locale === 'en' ? item.title_en || item.title : item.title
              return {
                text: `[${item.period || '—'}] ${title}${item.organization ? ` @ ${item.organization}` : ''}`,
                tone: 'normal' as const,
              }
            })
          : [
              {
                text: t('Henüz timeline kaydı eklenmedi.', 'No timeline entries yet.'),
                tone: 'muted',
              },
            ]
    } else if (cmd === 'contact') {
      lines = [
        ...(config.contact_email
          ? [{ text: `Email:    ${config.contact_email}`, tone: 'accent' as const }]
          : []),
        ...(config.contact_github
          ? [{ text: `GitHub:   ${config.contact_github}`, tone: 'cyan' as const }]
          : []),
        ...(config.contact_linkedin
          ? [{ text: `LinkedIn: ${config.contact_linkedin}`, tone: 'cyan' as const }]
          : []),
        {
          text: t('→ /contact sayfasını aç', '→ Open /contact page'),
          tone: 'muted',
          href: '/contact',
        },
      ]
    } else if (cmd === 'resume' || cmd === 'cv') {
      lines = [
        {
          text: t('Özgeçmiş sayfasına yönlendiriliyor...', 'Opening resume page...'),
          tone: 'accent',
        },
      ]
      setTimeout(() => router.push('/resume'), 400)
    } else if (cmd === 'theme') {
      toggleTheme()
      lines = [{ text: t('Tema değiştirildi.', 'Theme toggled.'), tone: 'accent' }]
    } else if (cmd === 'lang') {
      const next = arg === 'tr' || arg === 'en' ? arg : locale === 'tr' ? 'en' : 'tr'
      setLocale(next)
      lines = [
        {
          text:
            next === 'en'
              ? 'Language switched to English (EN).'
              : 'Dil Türkçe (TR) olarak değiştirildi.',
          tone: 'accent',
        },
      ]
    } else {
      lines = [
        {
          text: t(
            `Komut bulunamadı: "${trimmed}". Yardım için "help" yaz.`,
            `Command not found: "${trimmed}". Type "help" for available commands.`
          ),
          tone: 'error',
        },
      ]
    }

    setEntries((prev) => [...prev, { id: Date.now() + Math.random(), command: trimmed, lines }])
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    runCommand(input)
    setInput('')
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      const next = Math.min(history.length - 1, histIdx + 1)
      if (history[next] !== undefined) {
        setHistIdx(next)
        setInput(history[next])
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const next = histIdx - 1
      if (next < 0) {
        setHistIdx(-1)
        setInput('')
      } else if (history[next] !== undefined) {
        setHistIdx(next)
        setInput(history[next])
      }
    } else if (e.key === 'Tab') {
      e.preventDefault()
      const found = COMMANDS.find((c) => c.startsWith(input.trim().toLowerCase()))
      if (found) setInput(found)
    }
  }

  const toneClass = (tone?: string) => {
    if (tone === 'accent') return 'text-orange-400'
    if (tone === 'cyan') return 'text-cyan-400'
    if (tone === 'error') return 'text-rose-400'
    if (tone === 'muted') return 'text-zinc-500'
    return 'text-zinc-200'
  }

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-12 sm:py-16">
        <div
          onClick={() => inputRef.current?.focus()}
          className="rounded-2xl border border-rule-strong bg-[#0c0e16] text-zinc-200 shadow-2xl overflow-hidden cursor-text"
        >
          {/* Window header */}
          <div className="px-4 py-3 border-b border-white/10 bg-white/[0.03] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500/80" />
              <span className="w-3 h-3 rounded-full bg-amber-400/80" />
              <span className="w-3 h-3 rounded-full bg-emerald-400/80" />
            </div>
            <span className="font-mono text-xs text-zinc-400">
              emir@portfolio: ~ ({locale.toUpperCase()})
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setLocale(locale === 'tr' ? 'en' : 'tr')
              }}
              className="font-mono text-[11px] px-2 py-0.5 rounded bg-white/[0.06] hover:bg-orange-500/20 text-zinc-300 hover:text-orange-300 border border-white/10 transition-colors"
              title={t("İngilizce'ye geç", 'Switch to Turkish')}
            >
              {locale === 'tr' ? 'EN' : 'TR'}
            </button>
          </div>

          {/* Output */}
          <div className="p-5 sm:p-6 font-mono text-xs sm:text-sm space-y-4 min-h-[420px] max-h-[65vh] overflow-y-auto">
            {entries.map((entry) => (
              <div key={entry.id} className="space-y-1.5">
                {entry.command && (
                  <p className="text-zinc-400">
                    <span className="text-orange-400">emir@cica</span>
                    <span className="text-zinc-500">:~$</span>{' '}
                    <span className="text-zinc-100">{entry.command}</span>
                  </p>
                )}
                {entry.lines.map((line, i) =>
                  line.href ? (
                    <button
                      key={i}
                      type="button"
                      onClick={() => router.push(line.href!)}
                      className={`block text-left hover:underline ${toneClass(line.tone)}`}
                    >
                      {line.text}
                    </button>
                  ) : (
                    <p
                      key={i}
                      className={`leading-relaxed whitespace-pre-wrap ${toneClass(line.tone)}`}
                    >
                      {line.text}
                    </p>
                  )
                )}
              </div>
            ))}

            {/* Prompt */}
            <form onSubmit={onSubmit} className="flex items-center gap-2 pt-1">
              <span className="shrink-0">
                <span className="text-orange-400">emir@cica</span>
                <span className="text-zinc-500">:~$</span>
              </span>
              <input
                ref={inputRef}
                type="text"
                autoFocus
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                aria-label={t('Terminal komut girişi', 'Terminal command input')}
                className="flex-1 bg-transparent text-zinc-100 outline-none caret-orange-400"
              />
            </form>
            <div ref={bottomRef} />
          </div>

          {/* Quick command chips */}
          <div className="px-5 py-3 border-t border-white/10 bg-white/[0.02] flex flex-wrap gap-2">
            {[
              'help',
              'whoami',
              'projects',
              'skills',
              'timeline',
              'blog',
              'resume',
              'lang',
              'clear',
            ].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => runCommand(c)}
                className="font-mono text-[11px] px-2.5 py-1 rounded bg-white/[0.05] hover:bg-orange-500/20 text-zinc-300 hover:text-orange-300 border border-white/10 transition-colors"
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </main>
      <Footer name={fullName} />
    </div>
  )
}
