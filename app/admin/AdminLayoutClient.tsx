'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import {
  FileText,
  FolderKanban,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Moon,
  PenSquare,
  Settings,
  Sun,
  X,
} from 'lucide-react'
import { createBrowserSupabase } from '@/lib/supabase-browser'
import { useTheme } from '@/app/providers'

const navItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/projects', label: 'Projeler', icon: FolderKanban },
  { href: '/admin/blog', label: 'Yazılar', icon: PenSquare },
  { href: '/admin/skills', label: 'Yetenekler', icon: Layers },
  { href: '/admin/messages', label: 'Mesajlar', icon: Mail },
  { href: '/admin/settings', label: 'Site Ayarları', icon: Settings },
  { href: '/admin/cv', label: 'CV', icon: FileText },
]

export default function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { theme, toggleTheme } = useTheme()
  const [checking, setChecking] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    setSidebarOpen(false)
    if (pathname === '/admin/login') {
      setChecking(false)
      return
    }
    const sb = createBrowserSupabase()
    sb.auth.getUser().then(({ data, error }) => {
      if (error || !data.user) {
        router.replace('/admin/login')
      }
      setChecking(false)
    })
  }, [pathname, router])

  const logout = async () => {
    const sb = createBrowserSupabase()
    await sb.auth.signOut()
    toast.success('Çıkış yapıldı')
    router.replace('/admin/login')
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
      <div className="px-5 py-5 border-b border-rule flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <img
            src="/brand-logo.png"
            alt="CICA"
            width={32}
            height={36}
            className="h-9 w-auto object-contain"
          />
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
            Admin
          </p>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="md:hidden p-1.5 rounded text-ink-secondary hover:text-ink"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-md text-sm transition-colors ${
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

      <div className="p-3 border-t border-rule space-y-1">
        <button
          type="button"
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-md text-sm text-ink-secondary hover:text-ink hover:bg-elevated/60 transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          {theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}
        </button>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-3 px-3.5 py-2 rounded-md text-sm text-ink-secondary hover:text-red-500 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Çıkış Yap
        </button>
      </div>
    </>
  )

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col md:flex-row">
      <div className="md:hidden sticky top-0 z-40 h-14 px-4 border-b border-rule bg-paper/90 backdrop-blur-md flex items-center justify-between">
        <Link href="/admin/dashboard" className="font-serif text-lg text-ink">
          Admin<span className="text-accent">.</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-md border border-rule text-ink-secondary"
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>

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

      <aside className="hidden md:flex w-60 shrink-0 border-r border-rule bg-card flex-col sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      <main className="flex-1 min-w-0">{children}</main>
    </div>
  )
}
