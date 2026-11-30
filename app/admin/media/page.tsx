'use client'
import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Copy, ExternalLink, FileText, RefreshCw, Trash2 } from 'lucide-react'
import Button from '@/components/ui/Button'

type MediaFile = {
  path: string
  name: string
  folder: string
  url: string
  size: number
  created_at: string
  mimetype: string
}

function formatBytes(bytes: number): string {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function AdminMedia() {
  const [files, setFiles] = useState<MediaFile[]>([])
  const [loading, setLoading] = useState(true)
  const [folder, setFolder] = useState<string>('all')

  const load = async () => {
    setLoading(true)
    const r = await fetch('/api/media')
    const d = r.ok ? await r.json() : []
    setFiles(Array.isArray(d) ? d : [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    if (folder === 'all') return files
    return files.filter((f) => f.folder === folder)
  }, [files, folder])

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success('URL kopyalandı')
    } catch {
      toast.error('Kopyalanamadı')
    }
  }

  const remove = async (file: MediaFile) => {
    if (!confirm(`"${file.path}" dosyasını Storage'dan kalıcı olarak silmek istiyor musun?`))
      return
    const res = await fetch('/api/media', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: file.path }),
    })
    if (res.ok) {
      toast.success('Dosya silindi')
      setFiles((prev) => prev.filter((f) => f.path !== file.path))
    } else {
      toast.error('Silinemedi')
    }
  }

  const folders = ['all', 'projects', 'blog', 'about', 'cv']

  return (
    <div className="p-6 sm:p-8 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">
            Storage
          </p>
          <h1 className="font-display text-3xl font-bold text-ink">Medya Yöneticisi</h1>
        </div>
        <Button size="sm" variant="ghost" onClick={load} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Yenile
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {folders.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFolder(f)}
            className={`px-3 py-1.5 rounded-lg font-mono text-xs border transition-colors ${
              folder === f
                ? 'bg-orange-600 text-white border-orange-600'
                : 'bg-card text-ink-secondary border-rule hover:border-rule-strong'
            }`}
          >
            {f === 'all' ? `Tümü (${files.length})` : f}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="font-mono text-xs text-ink-muted py-12 text-center">Yükleniyor...</p>
      ) : filtered.length === 0 ? (
        <p className="font-mono text-xs text-ink-muted py-12 text-center">
          Bu klasörde dosya yok.
        </p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((file) => {
            const isPdf =
              file.mimetype.includes('pdf') || file.name.toLowerCase().endsWith('.pdf')
            return (
              <div
                key={file.path}
                className="rounded-xl border border-rule bg-card overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-elevated/70 border-b border-rule overflow-hidden flex items-center justify-center">
                  {isPdf ? (
                    <div className="flex flex-col items-center gap-2 text-ink-muted">
                      <FileText className="w-8 h-8 text-accent" />
                      <span className="font-mono text-xs">PDF</span>
                    </div>
                  ) : (
                    <img
                      src={file.url}
                      alt={file.name}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-ink truncate" title={file.path}>
                      {file.name}
                    </p>
                    <p className="font-mono text-[11px] text-ink-muted mt-0.5">
                      {file.folder} · {formatBytes(file.size)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-rule">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyUrl(file.url)}
                        title="URL Kopyala"
                        className="p-1.5 rounded-md border border-rule text-ink-secondary hover:text-accent hover:border-accent transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Aç"
                        className="p-1.5 rounded-md border border-rule text-ink-secondary hover:text-ink transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(file)}
                      title="Sil"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 text-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Sil
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
