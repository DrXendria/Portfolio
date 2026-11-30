'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, FolderKanban, Mail, MailWarning, PenSquare } from 'lucide-react'

export default function Dashboard() {
  const [stats, setStats] = useState({ projects: 0, posts: 0, messages: 0, unread: 0 })

  useEffect(() => {
    Promise.all([
      fetch('/api/projects').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/blog').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/messages').then((r) => (r.ok ? r.json() : [])),
    ]).then(([projects, posts, messages]) => {
      const pList = Array.isArray(projects) ? projects : []
      const bList = Array.isArray(posts) ? posts : []
      const mList = Array.isArray(messages) ? messages : []
      setStats({
        projects: pList.length,
        posts: bList.length,
        messages: mList.length,
        unread: mList.filter((m: any) => !m.read).length,
      })
    })
  }, [])

  const cards = [
    { label: 'Projeler', value: stats.projects, href: '/admin/projects', icon: FolderKanban, highlight: false },
    { label: 'Yazılar', value: stats.posts, href: '/admin/blog', icon: PenSquare, highlight: false },
    { label: 'Toplam Mesaj', value: stats.messages, href: '/admin/messages', icon: Mail, highlight: false },
    { label: 'Okunmamış', value: stats.unread, href: '/admin/messages', icon: MailWarning, highlight: stats.unread > 0 },
  ]

  const quickLinks = [
    { href: '/admin/projects', label: 'Yeni Proje Ekle / Yönet' },
    { href: '/admin/blog', label: 'Yeni Blog Yazısı Yaz' },
    { href: '/admin/skills', label: 'Yetenek & Kategori Düzenle' },
    { href: '/admin/settings', label: 'Site Ayarlarını Güncelle' },
    { href: '/admin/cv', label: 'CV Dosyasını Güncelle' },
  ]

  return (
    <div className="p-6 sm:p-8 max-w-5xl">
      <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">Overview</p>
      <h1 className="font-serif text-3xl text-ink mb-8">Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map((c) => {
          const Icon = c.icon
          return (
            <Link
              key={c.label}
              href={c.href}
              className="rounded-lg border border-rule bg-card p-5 hover:border-rule-strong transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-xs text-ink-muted">{c.label}</span>
                <Icon className="w-4 h-4 text-ink-muted" />
              </div>
              <div className={`font-serif text-3xl ${c.highlight ? 'text-accent' : 'text-ink'}`}>
                {c.value}
              </div>
            </Link>
          )
        })}
      </div>

      <div className="rounded-lg border border-rule bg-card p-6 max-w-lg">
        <h2 className="font-serif text-xl text-ink mb-4">Hızlı Erişim</h2>
        <div className="divide-y divide-rule">
          {quickLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="flex items-center justify-between py-3 text-sm text-ink-secondary hover:text-accent transition-colors group"
            >
              <span>{l.label}</span>
              <ArrowUpRight className="w-4 h-4 text-ink-muted group-hover:text-accent transition-colors" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
