'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import {
  BookOpen,
  CalendarClock,
  ExternalLink,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Moon,
  PenSquare,
  Settings,
  ShieldAlert,
  Sun,
  X,
} from 'lucide-react'
import { useTheme } from '@/app/providers'

const IDLE_LIMIT_MS = 30 * 60 * 1000 // 30 minutes inactivity timeout
const TAB_KEY = 'cica_admin_tab'

const navItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/projects', label: 'Projeler', icon: FolderKanban },
  { href: '/admin/blog', label: 'Yazılar', icon: PenSquare },
  { href: '/admin/skills', label: 'Yetenekler', icon: Layers },
  { href: '/admin/timeline', label: 'Timeline', icon: CalendarClock },
  { href: '/admin/publications', label: 'Yayınlar', icon: BookOpen },
  { href: '/admin/messages', label: 'Mesajlar', icon: Mail },
  { href: '/admin/media', label: 'Medya', icon: ImageIcon },
  { href: '/admin/settings', label: 'Site Ayarları', icon: Settings },
  { href: '/admin/cv', label: 'CV', icon: FileText },
  { href: '/admin/audit', label: 'Audit Log', icon: ShieldAlert },
]

export default function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { theme, toggleTheme } = useTheme()
  const [checking, setChecking] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    setSidebarOpen(false)
  }, [pathname])

  useEffect(() => {
    if (pathname === '/admin/login') {
      setChecking(false)
      return
    }

    // Require an active tab sessionStorage marker so closing the tab/browser forces re-login
    let hasTabSession = false
    try {
      hasTabSession = sessionStorage.getItem(TAB_KEY) === '1'
    } catch {
      hasTabSession = false
    }

    if (!hasTabSession) {
      fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
      router.replace('/admin/login?reason=expired')
      return
    }

    setChecking(false)

    // Client-side inactivity auto-logout timer (mirrors server-side 30m idle check)
    let timer: ReturnType<typeof setTimeout>
    let lastActivity = Date.now()

    const resetTimer = () => {
      clearTimeout(timer)
      timer = setTimeout(async () => {
        try {
          sessionStorage.removeItem(TAB_KEY)
        } catch {
          // Ignore
        }
        await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
        toast.error('Hareketsizlik nedeniyle oturum kapatıldı')
        router.replace('/admin/login?reason=timeout')
      }, IDLE_LIMIT_MS)
    }

    const onActivity = () => {
      const now = Date.now()
      if (now - lastActivity < 5000) return
      lastActivity = now
      resetTimer()
    }

    resetTimer()
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'] as const
    events.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true }))

    return () => {
      clearTimeout(timer)
      events.forEach((ev) => window.removeEventListener(ev, onActivity))
    }
  }, [pathname === '/admin/login', router])

  const logout = async () => {
    try {
      sessionStorage.removeItem(TAB_KEY)
    } catch {
      // Ignore
    }
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    toast.success('Çıkış yapıldı')
    router.replace('/admin/login')
    router.refresh()
  }

  if (pathname === '/admin/login') return <>{children}</>

  if (checking) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <span className="font-mono text-xs text-ink-muted animate-pulse tracking-widest">
          VERIFYING SESSION...
        </span>
      </div>
    )
  }

  const sidebarContent = (
    <>
      <div className="relative px-5 py-5 border-b border-rule flex flex-col items-center justify-center">
        <Link
          href="/admin/dashboard"
          className="flex flex-col items-center gap-1.5 hover:opacity-85 transition-opacity"
        >
          <img
            src="/brand-logo.png"
            alt="CICA"
            width={40}
            height={44}
            className="h-11 w-auto object-contain drop-shadow-[0_0_10px_rgba(255,123,28,0.35)]"
          />
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
            Admin Panel
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="md:hidden absolute right-3 top-3 p-1.5 rounded text-ink-secondary hover:text-ink"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors ${
                active
                  ? 'bg-elevated text-ink font-medium'
                  : 'text-ink-secondary hover:text-ink hover:bg-elevated/60'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-accent' : 'text-ink-muted'}`} />
              {item.label}
            </Link>
          )
        })}
      </nav>
    </>
  )

  return (
    <div className="min-h-screen bg-paper text-ink flex">
      {/* Mobile drawer overlay */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-card border-r border-rule flex flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 border-r border-rule bg-card flex-col sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Main content area with persistent top-right controls */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-40 h-14 px-4 sm:px-8 border-b border-rule bg-paper/85 backdrop-blur-lg flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg border border-rule bg-card text-ink-secondary hover:text-ink"
              aria-label="Menüyü aç"
            >
              <Menu className="w-4 h-4" />
            </button>
            <Link href="/admin/dashboard" className="md:hidden flex items-center">
              <img
                src="/brand-logo.png"
                alt="CICA"
                width={28}
                height={32}
                className="h-8 w-auto object-contain"
              />
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rule bg-card text-xs font-medium text-ink-secondary hover:text-ink hover:border-rule-strong transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Siteyi Gör</span>
            </a>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Açık tema' : 'Koyu tema'}
              title={theme === 'dark' ? 'Açık tema' : 'Koyu tema'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-rule bg-card text-ink-secondary hover:text-ink hover:border-rule-strong transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-orange-600" />
              )}
            </button>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Çıkış Yap</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  )
}
