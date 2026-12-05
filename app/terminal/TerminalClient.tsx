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
  SpokenLanguage,
  TimelineItem,
} from '@/lib/supabase'

type Dir = '~' | '~/projects' | '~/blog' | '~/skills' | '~/timeline'

const TERMINAL_STATE_KEY = 'cica_terminal_state'
const VALID_DIRS = new Set<Dir>(['~', '~/projects', '~/blog', '~/skills', '~/timeline'])

type Line = {
  text: string
  tone?: 'normal' | 'accent' | 'cyan' | 'muted' | 'error'
  href?: string
}

type Entry = {
  id: number
  command?: string
  cwd?: Dir
  isWelcome?: boolean
  lines: Line[]
}

type Props = {
  config: SiteConfig
  projects: Project[]
  posts: BlogPost[]
  categories: SkillCategory[]
  skills: Skill[]
  languages?: SpokenLanguage[]
  timeline: TimelineItem[]
}

const COMMANDS = [
  'help',
  'ls',
  'cd',
  'pwd',
  'cat',
  'open',
  'whoami',
  'projects',
  'blog',
  'skills',
  'timeline',
  'about',
  'contact',
  'resume',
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

function toFsName(name: string): string {
  return name.trim().replace(/\s+/g, '-').replace(/^-+|-+$/g, '')
}

function normalizeMatch(value: string): string {
  return value.trim().toLowerCase().replace(/[-_\s]+/g, '-')
}

function resolveDir(cwd: Dir, rawTarget: string): Dir | 'file' | null {
  const cleaned = rawTarget.trim().replace(/\/+$/, '')
  if (!cleaned || cleaned === '~' || cleaned === '/' || cleaned.toLowerCase() === 'home') {
    return '~'
  }
  if (cleaned === '.' || cleaned === './') return cwd
  if (cleaned === '..' || cleaned === '../') return '~'

  const noPrefix = cleaned.replace(/^(~\/|\.\/|\/)/, '').toLowerCase()
  if (noPrefix === 'projects' || noPrefix === 'project') return '~/projects'
  if (noPrefix === 'blog' || noPrefix === 'posts') return '~/blog'
  if (noPrefix === 'skills') return '~/skills'
  if (noPrefix === 'timeline') return '~/timeline'

  if (
    noPrefix === 'about.txt' ||
    noPrefix === 'about' ||
    noPrefix === 'contact.txt' ||
    noPrefix === 'contact' ||
    noPrefix === 'resume.pdf' ||
    noPrefix === 'resume' ||
    noPrefix === 'cv'
  ) {
    return 'file'
  }

  return null
}

function getWelcomeLines(locale: 'tr' | 'en'): Line[] {
  if (locale === 'en') {
    return [
      {
        text: 'CICA Portfolio CLI v1.0 — Type "help" to see available commands.',
        tone: 'accent',
      },
    ]
  }
  return [
    {
      text: 'CICA Portfolio CLI v1.0 — Komutları görmek için "help" yaz.',
      tone: 'accent',
    },
  ]
}

export default function TerminalClient({
  config,
  projects,
  posts,
  categories,
  skills,
  languages = [],
  timeline,
}: Props) {
  const router = useRouter()
  const { locale, setLocale } = useLocale()
  const { theme, setTheme, toggleTheme } = useTheme()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const [cwd, setCwd] = useState<Dir>('~')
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
  const hydratedRef = useRef(false)

  const fullName = `${config.hero_name || 'Emir'} ${config.hero_surname || 'Cica'}`.trim()

  // Restore directory, output log, and command history across browser Back / route visits
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(TERMINAL_STATE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed?.cwd && VALID_DIRS.has(parsed.cwd)) {
          setCwd(parsed.cwd as Dir)
        }
        if (Array.isArray(parsed?.entries)) {
          setEntries(
            parsed.entries.map((e: Entry) =>
              e.isWelcome ? { ...e, lines: getWelcomeLines(locale) } : e
            )
          )
        }
        if (Array.isArray(parsed?.history)) {
          setHistory(
            parsed.history.filter((h: unknown): h is string => typeof h === 'string')
          )
        }
      }
    } catch {
      // Ignore storage access errors
    } finally {
      hydratedRef.current = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Persist terminal state on every change
  useEffect(() => {
    if (!hydratedRef.current) return
    try {
      window.sessionStorage.setItem(
        TERMINAL_STATE_KEY,
        JSON.stringify({
          cwd,
          entries: entries.slice(-80),
          history: history.slice(0, 50),
        })
      )
    } catch {
      // Ignore storage quota/access errors
    }
  }, [cwd, entries, history])

  useEffect(() => {
    setEntries((prev) =>
      prev.map((e) => (e.isWelcome ? { ...e, lines: getWelcomeLines(locale) } : e))
    )
  }, [locale])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [entries])

  const openHref = (label: string, href: string): Line[] => {
    if (/^https?:\/\//i.test(href)) {
      window.open(href, '_blank', 'noopener,noreferrer')
    } else {
      setTimeout(() => router.push(href), 300)
    }
    return [
      {
        text: t(`→ Açılıyor: ${label} (${href})`, `→ Opening: ${label} (${href})`),
        tone: 'accent',
      },
    ]
  }

  const findProject = (query: string) => {
    const qRaw = query.trim()
    if (!qRaw) return null
    if (/^\d+$/.test(qRaw)) {
      return projects[parseInt(qRaw, 10) - 1] || null
    }
    const qNorm = normalizeMatch(qRaw)
    return (
      projects.find((p) => {
        const titleTr = p.title || ''
        const titleEn = p.title_en || ''
        return (
          normalizeMatch(p.slug || '') === qNorm ||
          normalizeMatch(toFsName(titleTr)) === qNorm ||
          normalizeMatch(toFsName(titleEn)) === qNorm ||
          normalizeMatch(titleTr).includes(qNorm) ||
          (titleEn && normalizeMatch(titleEn).includes(qNorm))
        )
      }) || null
    )
  }

  const findPost = (query: string) => {
    const qRaw = query.trim()
    if (!qRaw) return null
    if (/^\d+$/.test(qRaw)) {
      return posts[parseInt(qRaw, 10) - 1] || null
    }
    const qNorm = normalizeMatch(qRaw)
    return (
      posts.find((p) => {
        const titleTr = p.title || ''
        const titleEn = p.title_en || ''
        return (
          normalizeMatch(p.slug) === qNorm ||
          normalizeMatch(toFsName(titleTr)) === qNorm ||
          normalizeMatch(toFsName(titleEn)) === qNorm ||
          normalizeMatch(titleTr).includes(qNorm) ||
          (titleEn && normalizeMatch(titleEn).includes(qNorm))
        )
      }) || null
    )
  }

  const findCategory = (query: string) => {
    const qRaw = query.trim()
    if (!qRaw) return null
    if (/^\d+$/.test(qRaw)) {
      return categories[parseInt(qRaw, 10) - 1] || null
    }
    const qNorm = normalizeMatch(qRaw)
    return (
      categories.find(
        (c) =>
          normalizeMatch(c.name).includes(qNorm) ||
          (c.name_en && normalizeMatch(c.name_en).includes(qNorm))
      ) || null
    )
  }

  const findTimelineItem = (query: string) => {
    const qRaw = query.trim()
    if (!qRaw) return null
    if (/^\d+$/.test(qRaw)) {
      return timeline[parseInt(qRaw, 10) - 1] || null
    }
    const qNorm = normalizeMatch(qRaw)
    return (
      timeline.find(
        (item) =>
          normalizeMatch(item.title).includes(qNorm) ||
          (item.title_en && normalizeMatch(item.title_en).includes(qNorm)) ||
          normalizeMatch(item.organization || '').includes(qNorm) ||
          (item.organization_en && normalizeMatch(item.organization_en).includes(qNorm))
      ) || null
    )
  }

  const listDirectory = (dir: Dir): Line[] => {
    if (dir === '~') {
      return [
        { text: 'projects/   blog/   skills/   timeline/', tone: 'cyan' },
        { text: 'about.txt   contact.txt   resume.pdf', tone: 'normal' },
      ]
    }
    if (dir === '~/projects') {
      if (projects.length === 0) {
        return [{ text: t('Henüz proje bulunmuyor.', 'No projects found yet.'), tone: 'muted' }]
      }
      return [
        ...projects.map((p, idx) => {
          const title = locale === 'en' ? p.title_en || p.title : p.title
          return {
            text: `${String(idx + 1).padStart(2, '0')}. ${toFsName(title)}  [${(p.tech_stack || []).slice(0, 3).join(', ')}]`,
            tone: 'cyan' as const,
            href: `/projects/${p.slug || p.id}`,
          }
        }),
        {
          text: t(
            '↳ open Aegis-Vault | cat Aegis-Vault | open 1',
            '↳ open Aegis-Vault | cat Aegis-Vault | open 1'
          ),
          tone: 'muted',
        },
      ]
    }
    if (dir === '~/blog') {
      if (posts.length === 0) {
        return [{ text: t('Henüz yayınlanmış yazı yok.', 'No published posts yet.'), tone: 'muted' }]
      }
      return [
        ...posts.map((p, idx) => {
          const title = locale === 'en' ? p.title_en || p.title : p.title
          return {
            text: `${String(idx + 1).padStart(2, '0')}. ${p.slug}  — ${title}`,
            tone: 'cyan' as const,
            href: `/blog/${p.slug}`,
          }
        }),
        {
          text: '↳ open <slug> | cat <slug> | open 1',
          tone: 'muted',
        },
      ]
    }
    if (dir === '~/skills') {
      if (categories.length === 0 && languages.length === 0) {
        return [{ text: t('Henüz yetenek eklenmedi.', 'No skills added yet.'), tone: 'muted' }]
      }
      const catLines: Line[] = categories.map((cat) => {
        const catName = locale === 'en' ? cat.name_en || cat.name : cat.name
        const list = skills
          .filter((s) => s.category_id === cat.id)
          .map((s) => {
            const sName = locale === 'en' ? s.name_en || s.name : s.name
            const badge = s.cert_name ? ` [${s.cert_name}${s.cert_score ? ` · ${s.cert_score}` : ''}]` : ''
            return `${sName}${badge}`
          })
          .join(', ')
        return {
          text: `${catName}: ${list || '—'}`,
          tone: 'normal' as const,
        }
      })

      if (languages.length > 0) {
        const langSummary = languages
          .map((l) => {
            const name = locale === 'en' ? l.name_en || l.name : l.name
            const linked = l.timeline_item_id
              ? timeline.find((tl) => tl.id === l.timeline_item_id)
              : undefined
            const certTitle =
              l.cert_name ||
              (linked ? (locale === 'en' ? linked.title_en || linked.title : linked.title) : '')
            const certPart = certTitle
              ? ` · ${certTitle}${l.cert_score ? ` ${l.cert_score}` : ''}`
              : ''
            return `${name} (${l.cefr}${certPart})`
          })
          .join(', ')
        catLines.push({
          text: `${t('Diller', 'Languages')}: ${langSummary}`,
          tone: 'cyan',
        })
      }

      return catLines
    }
    // ~/timeline
    if (timeline.length === 0) {
      return [{ text: t('Henüz timeline kaydı eklenmedi.', 'No timeline entries yet.'), tone: 'muted' }]
    }
    return timeline.map((item, idx) => {
      const title = locale === 'en' ? item.title_en || item.title : item.title
      const org = locale === 'en' ? item.organization_en || item.organization : item.organization
      return {
        text: `${String(idx + 1).padStart(2, '0')}. [${item.period || '—'}] ${title}${org ? ` @ ${org}` : ''}`,
        tone: 'normal' as const,
      }
    })
  }

  const readAbout = (): Line[] => {
    const bio = stripHtml(
      locale === 'en' ? config.about_text_en || config.about_text : config.about_text
    )
    return [
      {
        text: bio || t('Henüz biyografi eklenmemiş.', 'No biography added yet.'),
        tone: 'normal',
      },
      { text: t('→ /about sayfasını aç', '→ Open /about page'), tone: 'cyan', href: '/about' },
    ]
  }

  const readContact = (): Line[] => [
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

  const catProject = (p: Project): Line[] => {
    const title = locale === 'en' ? p.title_en || p.title : p.title
    const desc = stripHtml(
      locale === 'en'
        ? p.description_en || p.long_description_en || p.description || p.long_description
        : p.description || p.long_description
    )
    return [
      { text: title, tone: 'accent' },
      ...(desc ? [{ text: desc, tone: 'normal' as const }] : []),
      ...(p.tech_stack?.length
        ? [{ text: `Stack: ${p.tech_stack.join(', ')}`, tone: 'cyan' as const }]
        : []),
      ...(p.live_url ? [{ text: `Live:   ${p.live_url}`, tone: 'muted' as const }] : []),
      ...(p.github_url ? [{ text: `GitHub: ${p.github_url}`, tone: 'muted' as const }] : []),
      {
        text: t(`→ /projects/${p.slug || p.id} aç`, `→ Open /projects/${p.slug || p.id}`),
        tone: 'cyan',
        href: `/projects/${p.slug || p.id}`,
      },
    ]
  }

  const catPost = (p: BlogPost): Line[] => {
    const title = locale === 'en' ? p.title_en || p.title : p.title
    const excerpt = stripHtml(locale === 'en' ? p.excerpt_en || p.excerpt : p.excerpt)
    return [
      { text: title, tone: 'accent' },
      ...(excerpt ? [{ text: excerpt, tone: 'normal' as const }] : []),
      ...(p.tags?.length
        ? [{ text: `Tags: ${p.tags.map((tg) => `#${tg}`).join(' ')}`, tone: 'cyan' as const }]
        : []),
      {
        text: t(`→ /blog/${p.slug} aç`, `→ Open /blog/${p.slug}`),
        tone: 'cyan',
        href: `/blog/${p.slug}`,
      },
    ]
  }

  const runCommand = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) return

    const parts = trimmed.split(/\s+/)
    const cmd = parts[0].toLowerCase()
    const arg = parts.slice(1).join(' ').trim()
    const promptDir = cwd

    setHistory((h) => [trimmed, ...h].slice(0, 50))
    setHistIdx(-1)

    if (cmd === 'clear') {
      setEntries([])
      return
    }

    let lines: Line[] = []

    if (cmd === 'help') {
      lines = [
        { text: t('ls [dizin]          — Bulunduğun veya belirttiğin dizini listele', 'ls [dir]            — List current or target directory'), tone: 'normal' },
        { text: t('cd <dizin>          — Dizine geç (projects, blog, skills, timeline, ..)', 'cd <dir>            — Change directory (projects, blog, skills, timeline, ..)'), tone: 'normal' },
        { text: t('pwd                 — Bulunduğun dizin yolunu göster', 'pwd                 — Print working directory'), tone: 'normal' },
        { text: t('cat <öğe>           — Dosya, proje veya yazı özetini oku', 'cat <item>          — Read file, project, or post summary'), tone: 'normal' },
        { text: t('open <öğe>          — Sayfa, proje veya yazıyı aç (örn: open Aegis-Vault)', 'open <item>         — Open page, project, or post (e.g. open Aegis-Vault)'), tone: 'normal' },
        { text: t('whoami              — Kısa profil bilgisi', 'whoami              — Short profile summary'), tone: 'normal' },
        { text: t('theme [dark|light]  — Temayı değiştir veya sabitle', 'theme [dark|light]  — Switch theme'), tone: 'normal' },
        { text: t('lang [tr|en]        — Dili değiştir (TR / EN)', 'lang [tr|en]        — Switch language (TR / EN)'), tone: 'normal' },
        { text: t('clear               — Ekranı temizle', 'clear               — Clear terminal output'), tone: 'normal' },
      ]
    } else if (cmd === 'pwd') {
      const pathMap: Record<Dir, string> = {
        '~': '/home/emir',
        '~/projects': '/home/emir/projects',
        '~/blog': '/home/emir/blog',
        '~/skills': '/home/emir/skills',
        '~/timeline': '/home/emir/timeline',
      }
      lines = [{ text: pathMap[cwd], tone: 'normal' }]
    } else if (cmd === 'cd') {
      const resolved = resolveDir(cwd, arg)
      if (resolved === 'file') {
        lines = [
          {
            text: t(
              `cd: ${arg}: Bir dizin değil (okumak için "cat", açmak için "open" yaz)`,
              `cd: ${arg}: Not a directory (use "cat" to read or "open" to view)`
            ),
            tone: 'error',
          },
        ]
      } else if (!resolved) {
        lines = [
          {
            text: t(`cd: ${arg}: Böyle bir dizin yok`, `cd: ${arg}: No such directory`),
            tone: 'error',
          },
        ]
      } else {
        setCwd(resolved)
        setEntries((prev) => [
          ...prev,
          { id: Date.now() + Math.random(), command: trimmed, cwd: promptDir, lines: [] },
        ])
        return
      }
    } else if (cmd === 'ls') {
      const nonFlagArgs = parts.slice(1).filter((p) => !p.startsWith('-'))
      const targetArg = nonFlagArgs.join(' ').trim()
      if (!targetArg) {
        lines = listDirectory(cwd)
      } else {
        const resolved = resolveDir(cwd, targetArg)
        if (resolved && resolved !== 'file') {
          lines = listDirectory(resolved)
        } else {
          lines = [
            {
              text: t(
                `ls: ${targetArg}: Böyle bir dosya veya dizin yok`,
                `ls: ${targetArg}: No such file or directory`
              ),
              tone: 'error',
            },
          ]
        }
      }
    } else if (cmd === 'cat') {
      if (!arg) {
        lines = [
          {
            text: t('Kullanım: cat <dosya|proje|yazı>', 'Usage: cat <file|project|post>'),
            tone: 'muted',
          },
        ]
      } else {
        const cleaned = arg.replace(/^(~\/|\.\/|\/)/, '')
        const slashIdx = cleaned.indexOf('/')
        const prefix = slashIdx !== -1 ? cleaned.slice(0, slashIdx).toLowerCase() : ''
        const sub = slashIdx !== -1 ? cleaned.slice(slashIdx + 1).trim() : cleaned
        const lower = cleaned.toLowerCase()

        if (lower === 'about.txt' || lower === 'about') {
          lines = readAbout()
        } else if (lower === 'contact.txt' || lower === 'contact') {
          lines = readContact()
        } else if (lower === 'resume.pdf' || lower === 'resume' || lower === 'cv') {
          lines = [
            {
              text: t(
                'Özgeçmiş PDF önizleme dosyası. Açmak için "open resume.pdf" yaz.',
                'Resume PDF file. Type "open resume.pdf" to view.'
              ),
              tone: 'normal',
            },
            { text: '→ /resume', tone: 'cyan', href: '/resume' },
          ]
        } else if (prefix === 'projects' || prefix === 'project' || (!prefix && cwd === '~/projects')) {
          const found = findProject(sub)
          lines = found
            ? catProject(found)
            : [{ text: t(`cat: ${arg}: Proje bulunamadı`, `cat: ${arg}: Project not found`), tone: 'error' }]
        } else if (prefix === 'blog' || prefix === 'posts' || (!prefix && cwd === '~/blog')) {
          const found = findPost(sub)
          lines = found
            ? catPost(found)
            : [{ text: t(`cat: ${arg}: Yazı bulunamadı`, `cat: ${arg}: Post not found`), tone: 'error' }]
        } else if (prefix === 'skills' || (!prefix && cwd === '~/skills')) {
          const cat = findCategory(sub)
          if (cat) {
            const catName = locale === 'en' ? cat.name_en || cat.name : cat.name
            const list = skills
              .filter((s) => s.category_id === cat.id)
              .map((s) => (locale === 'en' ? s.name_en || s.name : s.name))
              .join(', ')
            lines = [
              { text: catName, tone: 'accent' },
              { text: list || '—', tone: 'normal' },
            ]
          } else {
            lines = [{ text: t(`cat: ${arg}: Bulunamadı`, `cat: ${arg}: Not found`), tone: 'error' }]
          }
        } else if (prefix === 'timeline' || (!prefix && cwd === '~/timeline')) {
          const item = findTimelineItem(sub)
          if (item) {
            const title = locale === 'en' ? item.title_en || item.title : item.title
            const org = locale === 'en' ? item.organization_en || item.organization : item.organization
            const desc = locale === 'en' ? item.description_en || item.description : item.description
            lines = [
              { text: `[${item.period || '—'}] ${title}`, tone: 'accent' },
              ...(org ? [{ text: org, tone: 'cyan' as const }] : []),
              ...(desc ? [{ text: desc, tone: 'normal' as const }] : []),
              ...(item.url ? [{ text: item.url, tone: 'muted' as const, href: item.url }] : []),
            ]
          } else {
            lines = [{ text: t(`cat: ${arg}: Kayıt bulunamadı`, `cat: ${arg}: Entry not found`), tone: 'error' }]
          }
        } else {
          lines = [
            {
              text: t(`cat: ${arg}: Böyle bir dosya yok`, `cat: ${arg}: No such file`),
              tone: 'error',
            },
          ]
        }
      }
    } else if (cmd === 'open') {
      if (!arg) {
        const currentRoutes: Record<Dir, { label: string; href: string }> = {
          '~': { label: t('Ana Sayfa', 'Home'), href: '/' },
          '~/projects': { label: t('Projeler', 'Projects'), href: '/projects' },
          '~/blog': { label: 'Blog', href: '/blog' },
          '~/skills': { label: t('Yetenekler', 'Skills'), href: '/skills' },
          '~/timeline': { label: 'Timeline', href: '/about#timeline' },
        }
        lines = openHref(currentRoutes[cwd].label, currentRoutes[cwd].href)
      } else {
        const cleaned = arg.replace(/^(~\/|\.\/|\/)/, '').replace(/\/+$/, '')
        const lower = cleaned.toLowerCase()
        const slashIdx = cleaned.indexOf('/')
        const prefix = slashIdx !== -1 ? cleaned.slice(0, slashIdx).toLowerCase() : ''
        const sub = slashIdx !== -1 ? cleaned.slice(slashIdx + 1).trim() : cleaned

        const pageRoutes: Record<string, { label: string; href: string }> = {
          '~': { label: t('Ana Sayfa', 'Home'), href: '/' },
          home: { label: t('Ana Sayfa', 'Home'), href: '/' },
          about: { label: t('Hakkımda', 'About'), href: '/about' },
          'about.txt': { label: t('Hakkımda', 'About'), href: '/about' },
          projects: { label: t('Projeler', 'Projects'), href: '/projects' },
          blog: { label: 'Blog', href: '/blog' },
          skills: { label: t('Yetenekler', 'Skills'), href: '/skills' },
          timeline: { label: 'Timeline', href: '/about#timeline' },
          contact: { label: t('İletişim', 'Contact'), href: '/contact' },
          'contact.txt': { label: t('İletişim', 'Contact'), href: '/contact' },
          resume: { label: t('Özgeçmiş', 'Resume'), href: '/resume' },
          'resume.pdf': { label: t('Özgeçmiş', 'Resume'), href: '/resume' },
          cv: { label: t('Özgeçmiş', 'Resume'), href: '/resume' },
        }

        if (prefix === 'projects' || prefix === 'project') {
          const found = findProject(sub)
          lines = found
            ? openHref(locale === 'en' ? found.title_en || found.title : found.title, `/projects/${found.slug || found.id}`)
            : [{ text: t(`open: Proje bulunamadı: "${sub}"`, `open: Project not found: "${sub}"`), tone: 'error' }]
        } else if (prefix === 'blog' || prefix === 'posts') {
          const found = findPost(sub)
          lines = found
            ? openHref(locale === 'en' ? found.title_en || found.title : found.title, `/blog/${found.slug}`)
            : [{ text: t(`open: Yazı bulunamadı: "${sub}"`, `open: Post not found: "${sub}"`), tone: 'error' }]
        } else if (pageRoutes[lower]) {
          lines = openHref(pageRoutes[lower].label, pageRoutes[lower].href)
        } else if (cwd === '~/projects') {
          const found = findProject(sub)
          lines = found
            ? openHref(locale === 'en' ? found.title_en || found.title : found.title, `/projects/${found.slug || found.id}`)
            : [{ text: t(`open: "${sub}" projelerde bulunamadı.`, `open: "${sub}" not found in projects.`), tone: 'error' }]
        } else if (cwd === '~/blog') {
          const found = findPost(sub)
          lines = found
            ? openHref(locale === 'en' ? found.title_en || found.title : found.title, `/blog/${found.slug}`)
            : [{ text: t(`open: "${sub}" blogda bulunamadı.`, `open: "${sub}" not found in blog.`), tone: 'error' }]
        } else if (cwd === '~/timeline') {
          const item = findTimelineItem(sub)
          if (item) {
            const title = locale === 'en' ? item.title_en || item.title : item.title
            lines = openHref(title, item.url || '/about#timeline')
          } else {
            lines = [{ text: t(`open: "${sub}" timeline içinde bulunamadı.`, `open: "${sub}" not found in timeline.`), tone: 'error' }]
          }
        } else if (cwd === '~/skills') {
          lines = openHref(t('Yetenekler', 'Skills'), '/skills')
        } else {
          lines = [
            {
              text: t(
                `open: "${arg}" bulunamadı. Önce "cd projects" / "cd blog" yap veya "open projects/Aegis-Vault" yaz.`,
                `open: "${arg}" not found. First run "cd projects" / "cd blog" or use "open projects/Aegis-Vault".`
              ),
              tone: 'error',
            },
          ]
        }
      }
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
      lines = readAbout()
    } else if (cmd === 'projects') {
      lines = listDirectory('~/projects')
    } else if (cmd === 'blog') {
      lines = listDirectory('~/blog')
    } else if (cmd === 'skills') {
      lines = listDirectory('~/skills')
    } else if (cmd === 'timeline') {
      lines = listDirectory('~/timeline')
    } else if (cmd === 'contact') {
      lines = readContact()
    } else if (cmd === 'resume' || cmd === 'cv') {
      lines = openHref(t('Özgeçmiş', 'Resume'), '/resume')
    } else if (cmd === 'theme') {
      const targetTheme = arg.toLowerCase()
      if (!targetTheme) {
        const nextTheme = theme === 'dark' ? 'light' : 'dark'
        toggleTheme()
        lines = [
          {
            text:
              nextTheme === 'dark'
                ? t('Tema koyu (dark) olarak değiştirildi.', 'Theme switched to dark.')
                : t('Tema açık (light) olarak değiştirildi.', 'Theme switched to light.'),
            tone: 'accent',
          },
        ]
      } else if (targetTheme === 'dark' || targetTheme === 'koyu') {
        if (theme === 'dark') {
          lines = [{ text: t('Tema zaten koyu (dark).', 'Theme is already dark.'), tone: 'muted' }]
        } else {
          setTheme('dark')
          lines = [
            { text: t('Tema koyu (dark) olarak değiştirildi.', 'Theme switched to dark.'), tone: 'accent' },
          ]
        }
      } else if (targetTheme === 'light' || targetTheme === 'açık' || targetTheme === 'acik') {
        if (theme === 'light') {
          lines = [{ text: t('Tema zaten açık (light).', 'Theme is already light.'), tone: 'muted' }]
        } else {
          setTheme('light')
          lines = [
            { text: t('Tema açık (light) olarak değiştirildi.', 'Theme switched to light.'), tone: 'accent' },
          ]
        }
      } else {
        lines = [
          {
            text: t('Kullanım: theme [dark|light]', 'Usage: theme [dark|light]'),
            tone: 'error',
          },
        ]
      }
    } else if (cmd === 'lang') {
      const targetLang = arg.toLowerCase()
      if (!targetLang) {
        const next = locale === 'tr' ? 'en' : 'tr'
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
      } else if (targetLang === 'tr' || targetLang === 'en') {
        if (locale === targetLang) {
          lines = [
            {
              text:
                targetLang === 'en'
                  ? 'Language is already English (EN).'
                  : 'Dil zaten Türkçe (TR).',
              tone: 'muted',
            },
          ]
        } else {
          setLocale(targetLang)
          lines = [
            {
              text:
                targetLang === 'en'
                  ? 'Language switched to English (EN).'
                  : 'Dil Türkçe (TR) olarak değiştirildi.',
              tone: 'accent',
            },
          ]
        }
      } else {
        lines = [{ text: t('Kullanım: lang [tr|en]', 'Usage: lang [tr|en]'), tone: 'error' }]
      }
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

    setEntries((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), command: trimmed, cwd: promptDir, lines },
    ])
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
      const spaceIdx = input.indexOf(' ')
      if (spaceIdx === -1) {
        const found = COMMANDS.find((c) => c.startsWith(input.trim().toLowerCase()))
        if (found) setInput(`${found} `)
        return
      }

      const cmd = input.slice(0, spaceIdx).toLowerCase()
      const rest = input.slice(spaceIdx + 1)
      const restLower = rest.toLowerCase()

      let candidates: string[] = []
      if (cmd === 'cd' || cmd === 'ls') {
        candidates = ['projects', 'blog', 'skills', 'timeline', ...(cmd === 'cd' ? ['..'] : [])]
      } else if (cmd === 'theme') {
        candidates = ['dark', 'light']
      } else if (cmd === 'lang') {
        candidates = ['tr', 'en']
      } else if (cmd === 'open' || cmd === 'cat') {
        if (restLower.startsWith('projects/')) {
          candidates = projects.map(
            (p) => `projects/${toFsName(locale === 'en' ? p.title_en || p.title : p.title)}`
          )
        } else if (restLower.startsWith('blog/')) {
          candidates = posts.map((p) => `blog/${p.slug}`)
        } else if (cwd === '~/projects') {
          candidates = projects.map((p) =>
            toFsName(locale === 'en' ? p.title_en || p.title : p.title)
          )
        } else if (cwd === '~/blog') {
          candidates = posts.map((p) => p.slug)
        } else if (cwd === '~/skills') {
          candidates = categories.map((c) =>
            toFsName(locale === 'en' ? c.name_en || c.name : c.name)
          )
        } else {
          candidates = [
            'about.txt',
            'contact.txt',
            'resume.pdf',
            'projects/',
            'blog/',
            'skills/',
            'timeline/',
          ]
        }
      }

      const match = candidates.find((c) => c.toLowerCase().startsWith(restLower))
      if (match) {
        setInput(`${cmd} ${match}`)
      }
    }
  }

  const toneClass = (tone?: string) => {
    if (tone === 'accent') return 'text-orange-600 dark:text-orange-400'
    if (tone === 'cyan') return 'text-cyan-700 dark:text-cyan-400'
    if (tone === 'error') return 'text-rose-600 dark:text-rose-400'
    if (tone === 'muted') return 'text-slate-500 dark:text-zinc-500'
    return 'text-slate-800 dark:text-zinc-200'
  }

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1 max-w-4xl w-full mx-auto px-6 py-12 sm:py-16">
        <div
          onClick={() => inputRef.current?.focus()}
          className="rounded-2xl border border-rule-strong bg-card dark:bg-[#0c0e16] text-slate-800 dark:text-zinc-200 shadow-xl dark:shadow-2xl overflow-hidden cursor-text transition-colors"
        >
          {/* Window header */}
          <div className="px-4 py-3 border-b border-rule dark:border-white/10 bg-elevated/70 dark:bg-white/[0.03] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500/80" />
              <span className="w-3 h-3 rounded-full bg-amber-400/80" />
              <span className="w-3 h-3 rounded-full bg-emerald-400/80" />
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-zinc-400">
              emir@portfolio: {cwd} ({locale.toUpperCase()})
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setLocale(locale === 'tr' ? 'en' : 'tr')
              }}
              className="font-mono text-[11px] px-2 py-0.5 rounded bg-card dark:bg-white/[0.06] hover:bg-orange-500/12 dark:hover:bg-orange-500/20 text-slate-700 dark:text-zinc-300 hover:text-orange-600 dark:hover:text-orange-300 border border-rule dark:border-white/10 transition-colors"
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
                  <p className="text-slate-500 dark:text-zinc-400">
                    <span className="text-orange-600 dark:text-orange-400">emir@cica</span>
                    <span className="text-slate-400 dark:text-zinc-500">:</span>
                    <span className="text-cyan-700 dark:text-cyan-400">{entry.cwd || '~'}</span>
                    <span className="text-slate-400 dark:text-zinc-500">$</span>{' '}
                    <span className="text-slate-900 dark:text-zinc-100">{entry.command}</span>
                  </p>
                )}
                {entry.lines.map((line, i) =>
                  line.href ? (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        if (/^https?:\/\//i.test(line.href!)) {
                          window.open(line.href!, '_blank', 'noopener,noreferrer')
                        } else {
                          router.push(line.href!)
                        }
                      }}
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
                <span className="text-orange-600 dark:text-orange-400">emir@cica</span>
                <span className="text-slate-400 dark:text-zinc-500">:</span>
                <span className="text-cyan-700 dark:text-cyan-400">{cwd}</span>
                <span className="text-slate-400 dark:text-zinc-500">$</span>
              </span>
              <input
                ref={inputRef}
                type="text"
                autoFocus
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                aria-label={t('Terminal komut girişi', 'Terminal command input')}
                className="flex-1 bg-transparent text-slate-900 dark:text-zinc-100 outline-none caret-orange-600 dark:caret-orange-400"
              />
            </form>
            <div ref={bottomRef} />
          </div>
        </div>
      </main>
      <Footer name={fullName} />
    </div>
  )
}
