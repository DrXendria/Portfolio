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

type Entry = {
  id: number
  command?: string
  lines: { text: string; tone?: 'normal' | 'accent' | 'cyan' | 'muted' | 'error'; href?: string }[]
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
  'theme',
  'clear',
]

export default function TerminalClient({
  config,
  projects,
  posts,
  categories,
  skills,
  timeline,
}: Props) {
  const router = useRouter()
  const { locale } = useLocale()
  const { toggleTheme } = useTheme()
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [histIdx, setHistIdx] = useState(-1)
  const [entries, setEntries] = useState<Entry[]>([
    {
      id: 0,
      lines: [
        {
          text: 'CICA Portfolio CLI v1.0 — Komutları görmek için "help" yaz.',
          tone: 'accent',
        },
        {
          text: 'Mevcut komutlar: help · whoami · about · projects · blog · skills · timeline · contact · resume · theme · clear',
          tone: 'muted',
        },
      ],
    },
  ])
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const fullName = `${config.hero_name || 'Emir'} ${config.hero_surname || 'Cica'}`.trim()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [entries])

  const runCommand = (raw: string) => {
    const cmd = raw.trim().toLowerCase()
    if (!cmd) return

    setHistory((h) => [raw.trim(), ...h].slice(0, 50))
    setHistIdx(-1)

    if (cmd === 'clear') {
      setEntries([])
      return
    }

    let lines: Entry['lines'] = []

    if (cmd === 'help') {
      lines = [
        { text: 'whoami     — Kısa profil bilgisi', tone: 'normal' },
        { text: 'about      — Hakkımda özeti', tone: 'normal' },
        { text: 'projects   — Projeleri listele', tone: 'normal' },
        { text: 'blog       — Yayınlanmış yazıları listele', tone: 'normal' },
        { text: 'skills     — Teknolojiler & kategoriler', tone: 'normal' },
        { text: 'timeline   — Eğitim, deneyim & sertifikalar', tone: 'normal' },
        { text: 'contact    — İletişim bilgileri', tone: 'normal' },
        { text: 'resume     — Yazdırılabilir CV sayfasını aç', tone: 'normal' },
        { text: 'theme      — Açık / Koyu tema değiştir', tone: 'normal' },
        { text: 'clear      — Ekranı temizle', tone: 'normal' },
      ]
    } else if (cmd === 'whoami') {
      lines = [
        { text: fullName, tone: 'accent' },
        { text: config.hero_title || 'Cybersecurity & Backend Developer', tone: 'cyan' },
        ...(config.hero_desc ? [{ text: config.hero_desc, tone: 'normal' as const }] : []),
      ]
    } else if (cmd === 'about') {
      lines = [
        { text: config.about_text || 'Henüz biyografi eklenmemiş.', tone: 'normal' },
        { text: '→ /about sayfasını aç', tone: 'cyan', href: '/about' },
      ]
    } else if (cmd === 'projects') {
      lines =
        projects.length > 0
          ? projects.map((p, idx) => ({
              text: `${String(idx + 1).padStart(2, '0')}. ${p.title}  [${(p.tech_stack || []).slice(0, 3).join(', ')}]`,
              tone: 'cyan' as const,
              href: `/projects/${p.slug || p.id}`,
            }))
          : [{ text: 'Henüz proje bulunmuyor.', tone: 'muted' }]
    } else if (cmd === 'blog') {
      lines =
        posts.length > 0
          ? posts.map((p, idx) => ({
              text: `${String(idx + 1).padStart(2, '0')}. ${p.title}`,
              tone: 'cyan' as const,
              href: `/blog/${p.slug}`,
            }))
          : [{ text: 'Henüz yayınlanmış yazı yok.', tone: 'muted' }]
    } else if (cmd === 'skills') {
      lines =
        categories.length > 0
          ? categories.map((cat) => {
              const list = skills
                .filter((s) => s.category_id === cat.id)
                .map((s) => s.name)
                .join(', ')
              return {
                text: `${cat.name}: ${list || '—'}`,
                tone: 'normal' as const,
              }
            })
          : [{ text: 'Henüz yetenek eklenmedi.', tone: 'muted' }]
    } else if (cmd === 'timeline') {
      lines =
        timeline.length > 0
          ? timeline.map((item) => ({
              text: `[${item.period || '—'}] ${item.title}${item.organization ? ` @ ${item.organization}` : ''}`,
              tone: 'normal' as const,
            }))
          : [{ text: 'Henüz timeline kaydı eklenmedi.', tone: 'muted' }]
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
        { text: '→ /contact sayfasını aç', tone: 'muted', href: '/contact' },
      ]
    } else if (cmd === 'resume') {
      lines = [{ text: 'Özgeçmiş sayfasına yönlendiriliyor...', tone: 'accent' }]
      setTimeout(() => router.push('/resume'), 400)
    } else if (cmd === 'theme') {
      toggleTheme()
      lines = [{ text: 'Tema değiştirildi.', tone: 'accent' }]
    } else {
      lines = [
        {
          text: `Komut bulunamadı: "${raw.trim()}". Yardım için "help" yaz.`,
          tone: 'error',
        },
      ]
    }

    setEntries((prev) => [...prev, { id: Date.now() + Math.random(), command: raw.trim(), lines }])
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
            <div className="w-12" />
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
                    <p key={i} className={`leading-relaxed whitespace-pre-wrap ${toneClass(line.tone)}`}>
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
                aria-label="Terminal command input"
                className="flex-1 bg-transparent text-zinc-100 outline-none caret-orange-400"
              />
            </form>
            <div ref={bottomRef} />
          </div>

          {/* Quick command chips */}
          <div className="px-5 py-3 border-t border-white/10 bg-white/[0.02] flex flex-wrap gap-2">
            {['help', 'whoami', 'projects', 'skills', 'timeline', 'blog', 'resume', 'clear'].map(
              (c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => runCommand(c)}
                  className="font-mono text-[11px] px-2.5 py-1 rounded bg-white/[0.05] hover:bg-orange-500/20 text-zinc-300 hover:text-orange-300 border border-white/10 transition-colors"
                >
                  {c}
                </button>
              )
            )}
          </div>
        </div>
      </main>
      <Footer name={fullName} />
    </div>
  )
}
