'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import {
  ArrowUpRight,
  Download,
  Eye,
  FolderKanban,
  Mail,
  MailWarning,
  PenSquare,
  Send,
} from 'lucide-react'
import Button from '@/components/ui/Button'

type TopItem = { id: string; title: string; views: number; kind: 'Blog' | 'Proje' }

const PAGE_LABELS: { path: string; label: string }[] = [
  { path: '/', label: 'Ana Sayfa' },
  { path: '/about', label: 'Hakkımda' },
  { path: '/projects', label: 'Projeler' },
  { path: '/blog', label: 'Blog' },
  { path: '/publications', label: 'Yayınlar' },
  { path: '/skills', label: 'Yetenekler' },
  { path: '/contact', label: 'İletişim' },
  { path: '/terminal', label: 'Terminal' },
  { path: '/resume', label: 'Özgeçmiş (CV)' },
]

export default function Dashboard() {
  const [stats, setStats] = useState({
    projects: 0,
    posts: 0,
    messages: 0,
    unread: 0,
    views: 0,
  })
  const [pageViews, setPageViews] = useState<Record<string, number>>({})
  const [topItems, setTopItems] = useState<TopItem[]>([])
  const [telegramReady, setTelegramReady] = useState<boolean | null>(null)
  const [testingTg, setTestingTg] = useState(false)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch('/api/projects').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/blog').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/messages').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/telegram/test').then((r) => (r.ok ? r.json() : { configured: false })),
      fetch('/api/views').then((r) => (r.ok ? r.json() : { pageViews: {} })),
    ]).then(([projects, posts, messages, tg, viewsRes]) => {
      const pList = Array.isArray(projects) ? projects : []
      const bList = Array.isArray(posts) ? posts : []
      const mList = Array.isArray(messages) ? messages : []
      const pvMap: Record<string, number> =
        viewsRes && typeof viewsRes.pageViews === 'object' ? viewsRes.pageViews : {}

      const pageViewsTotal = Object.values(pvMap).reduce(
        (acc, v) => acc + (Number(v) || 0),
        0
      )
      const projectViews = pList.reduce((acc: number, p: any) => acc + (Number(p.views) || 0), 0)
      const postViews = bList.reduce((acc: number, p: any) => acc + (Number(p.views) || 0), 0)

      setPageViews(pvMap)
      setStats({
        projects: pList.length,
        posts: bList.length,
        messages: mList.length,
        unread: mList.filter((m: any) => !m.read).length,
        views: pageViewsTotal + projectViews + postViews,
      })

      const combined: TopItem[] = [
        ...pList.map((p: any) => ({
          id: p.id,
          title: p.title,
          views: Number(p.views) || 0,
          kind: 'Proje' as const,
        })),
        ...bList.map((b: any) => ({
          id: b.id,
          title: b.title,
          views: Number(b.views) || 0,
          kind: 'Blog' as const,
        })),
      ]
        .filter((i) => i.views > 0)
        .sort((a, b) => b.views - a.views)
        .slice(0, 8)

      setTopItems(combined)
      setTelegramReady(Boolean(tg?.configured))
    })
  }, [])

  const sendTelegramTest = async () => {
    setTestingTg(true)
    try {
      const res = await fetch('/api/telegram/test', { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (res.ok) toast.success('Telegram test bildirimi gönderildi!')
      else toast.error(data.error || 'Telegram testi başarısız')
    } catch {
      toast.error('Bağlantı hatası')
    }
    setTestingTg(false)
  }

  const downloadBackup = async () => {
    setDownloading(true)
    try {
      const res = await fetch('/api/backup')
      if (!res.ok) throw new Error()
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success('JSON yedeği indirildi')
    } catch {
      toast.error('Yedek indirilemedi')
    }
    setDownloading(false)
  }

  const cards = [
    { label: 'Projeler', value: stats.projects, href: '/admin/projects', icon: FolderKanban, highlight: false },
    { label: 'Yazılar', value: stats.posts, href: '/admin/blog', icon: PenSquare, highlight: false },
    { label: 'Toplam Mesaj', value: stats.messages, href: '/admin/messages', icon: Mail, highlight: false },
    { label: 'Okunmamış', value: stats.unread, href: '/admin/messages', icon: MailWarning, highlight: stats.unread > 0 },
    { label: 'Görüntülenme', value: stats.views, href: '#page-views', icon: Eye, highlight: stats.views > 0 },
  ]

  const quickLinks = [
    { href: '/admin/projects', label: 'Yeni Proje Ekle / Sırala' },
    { href: '/admin/blog', label: 'Yeni Blog Yazısı Yaz' },
    { href: '/admin/skills', label: 'Yetenekler & Diller' },
    { href: '/admin/timeline', label: 'Eğitim, Deneyim & Sertifikalar' },
    { href: '/admin/publications', label: 'Yayınlar (Publications)' },
    { href: '/admin/settings', label: 'Site Ayarları, Konum & 2FA' },
    { href: '/admin/cv', label: 'CV Dosyasını Güncelle' },
  ]

  return (
    <div className="p-6 sm:p-8 max-w-5xl">
      <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">Overview</p>
      <h1 className="font-display text-3xl font-bold text-ink mb-8">Dashboard</h1>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {cards.map((c) => {
          const Icon = c.icon
          return (
            <Link
              key={c.label}
              href={c.href}
              className="rounded-xl border border-rule bg-card p-5 hover:border-rule-strong transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-[11px] text-ink-muted">{c.label}</span>
                <Icon className="w-4 h-4 text-ink-muted" />
              </div>
              <div className={`font-display text-3xl font-bold ${c.highlight ? 'text-accent' : 'text-ink'}`}>
                {c.value}
              </div>
            </Link>
          )
        })}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-rule bg-card p-6">
          <h2 className="font-display text-lg font-bold text-ink mb-4">Hızlı Erişim</h2>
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

        <div className="space-y-6">
          {/* Telegram Notification Status + Test */}
          <div className="rounded-xl border border-rule bg-card p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-ink">Telegram Bildirimleri</h2>
              <span
                className={`font-mono text-[11px] px-2.5 py-0.5 rounded-full border ${
                  telegramReady
                    ? 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                    : 'text-ink-muted border-rule bg-elevated'
                }`}
              >
                {telegramReady === null ? '...' : telegramReady ? 'Aktif' : 'Tanımlı Değil'}
              </span>
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed">
              İletişim formundan yeni mesaj geldiğinde anında Telegram&apos;a bildirim düşer.
              {!telegramReady && ' (.env / Vercel: TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID)'}
            </p>
            <Button
              size="sm"
              variant="accent"
              onClick={sendTelegramTest}
              disabled={testingTg || !telegramReady}
            >
              <Send className="w-3.5 h-3.5" />
              {testingTg ? 'Gönderiliyor...' : 'Test Bildirimi Gönder'}
            </Button>
          </div>

          {/* JSON Backup */}
          <div className="rounded-xl border border-rule bg-card p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-ink">Veri Yedekleme</h2>
            <p className="text-xs text-ink-secondary leading-relaxed">
              Tüm projeler, yazılar, yetenekler, mesajlar ve site ayarlarını tek JSON dosyası
              olarak indir.
            </p>
            <Button size="sm" variant="ghost" onClick={downloadBackup} disabled={downloading}>
              <Download className="w-3.5 h-3.5" />
              {downloading ? 'Hazırlanıyor...' : 'JSON Yedeği İndir'}
            </Button>
          </div>
        </div>
      </div>

      <div id="page-views" className="mt-6 grid md:grid-cols-2 gap-6 scroll-mt-20">
        <div className="rounded-xl border border-rule bg-card p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-lg font-bold text-ink">Sayfa Görüntülenmeleri</h2>
            <span className="font-mono text-[11px] text-ink-muted">Sadece Admin</span>
          </div>
          <div className="divide-y divide-rule">
            {PAGE_LABELS.map((pg) => {
              const count = pageViews[pg.path] || 0
              return (
                <div
                  key={pg.path}
                  className="py-2.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-ink truncate">{pg.label}</span>
                    <span className="font-mono text-[11px] text-ink-muted">{pg.path}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-accent tabular-nums shrink-0">
                    <Eye className="w-3.5 h-3.5" />
                    {count}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-xl border border-rule bg-card p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-lg font-bold text-ink">
              Proje &amp; Blog Görüntülenmeleri
            </h2>
            <span className="font-mono text-[11px] text-ink-muted">Sadece Admin</span>
          </div>
          {topItems.length > 0 ? (
            <div className="divide-y divide-rule">
              {topItems.map((item) => (
                <div
                  key={`${item.kind}-${item.id}`}
                  className="py-2.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-rule text-ink-muted shrink-0">
                      {item.kind}
                    </span>
                    <span className="text-ink truncate">{item.title}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-accent tabular-nums shrink-0">
                    <Eye className="w-3.5 h-3.5" />
                    {item.views}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-ink-muted py-6 text-center">
              Henüz proje veya blog görüntülenmesi kaydedilmedi.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
