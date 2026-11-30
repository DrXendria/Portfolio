'use client'
import { useEffect, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import dynamic from 'next/dynamic'
import { ArrowLeft, Plus, Upload, X } from 'lucide-react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { formatDate, slugify } from '@/lib/utils'
import { createBrowserSupabase } from '@/lib/supabase-browser'
import type { BlogPost } from '@/lib/supabase'

const RichEditor = dynamic(() => import('@/components/admin/RichEditor'), {
  ssr: false,
  loading: () => (
    <div className="rounded-lg border border-rule h-64 flex items-center justify-center font-mono text-xs text-ink-muted">
      Editor yükleniyor...
    </div>
  ),
})

const empty = (): Partial<BlogPost> => ({
  title: '',
  title_en: '',
  slug: '',
  excerpt: '',
  excerpt_en: '',
  content: '',
  content_en: '',
  tags: [],
  published: false,
  featured: false,
  cover_image: '',
})

export default function AdminBlog() {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [editing, setEditing] = useState<Partial<BlogPost> | null>(null)
  const [slugTouched, setSlugTouched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [activeLang, setActiveLang] = useState<'tr' | 'en'>('tr')
  const [tagsInput, setTagsInput] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const load = () =>
    fetch('/api/blog')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setPosts(Array.isArray(d) ? d : []))

  useEffect(() => {
    load()
  }, [])

  const startEdit = (post: Partial<BlogPost>, isExisting: boolean) => {
    setEditing(post)
    setTagsInput((post.tags || []).join(', '))
    setSlugTouched(isExisting)
    setActiveLang('tr')
  }

  const uploadImage = async (file: File) => {
    setUploading(true)
    try {
      const supabase = createBrowserSupabase()
      const ext = file.name.split('.').pop() || 'png'
      const fileName = `blog/${Date.now()}.${ext}`
      const { error } = await supabase.storage
        .from('images')
        .upload(fileName, file, { upsert: true })
      if (error) throw error
      const { data } = supabase.storage.from('images').getPublicUrl(fileName)
      setEditing((p) => ({ ...p!, cover_image: data.publicUrl }))
      toast.success('Görsel yüklendi')
    } catch {
      toast.error('Görsel yüklenemedi')
    }
    setUploading(false)
  }

  const save = async () => {
    if (!editing?.title?.trim()) {
      toast.error('Başlık zorunlu')
      return
    }
    setLoading(true)
    const payload = {
      ...editing,
      slug: editing.slug?.trim() || slugify(editing.title),
      published_at:
        editing.published && !editing.published_at
          ? new Date().toISOString()
          : editing.published_at,
    }
    const isNew = !editing.id
    const url = isNew ? '/api/blog' : `/api/blog/${editing.id}`
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (res.ok) {
      toast.success(isNew ? 'Yazı eklendi' : 'Güncellendi')
      setEditing(null)
      load()
    } else {
      toast.error('Hata oluştu')
    }
    setLoading(false)
  }

  const del = async (id: string) => {
    if (!confirm('Bu yazıyı silmek istediğinden emin misin?')) return
    const res = await fetch(`/api/blog/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Silindi')
      load()
    } else {
      toast.error('Silinemedi')
    }
  }

  if (editing !== null) {
    return (
      <div className="p-6 sm:p-8 max-w-3xl">
        <button
          type="button"
          onClick={() => setEditing(null)}
          className="inline-flex items-center gap-2 font-mono text-xs text-ink-muted hover:text-accent mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Geri
        </button>

        <h1 className="font-serif text-3xl text-ink mb-6">
          {editing.id ? 'Yazıyı Düzenle' : 'Yeni Yazı'}
        </h1>

        <div className="inline-flex rounded-md border border-rule bg-card p-0.5 mb-6">
          {(['tr', 'en'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setActiveLang(lang)}
              className={`px-4 py-1.5 rounded font-mono text-xs transition-colors ${
                activeLang === lang
                  ? 'bg-ink text-paper'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {lang === 'tr' ? 'Türkçe' : 'English'}
            </button>
          ))}
        </div>

        <div className="space-y-5">
          {activeLang === 'tr' ? (
            <>
              <Input
                label="Başlık (TR)"
                value={editing.title || ''}
                onChange={(e) => {
                  const title = e.target.value
                  setEditing((p) => ({
                    ...p!,
                    title,
                    slug: !slugTouched ? slugify(title) : p?.slug || '',
                  }))
                }}
              />
              <Input
                label="Slug (URL)"
                value={editing.slug || ''}
                onChange={(e) => {
                  setSlugTouched(true)
                  setEditing((p) => ({ ...p!, slug: e.target.value }))
                }}
              />
              <Input
                label="Özet (TR)"
                value={editing.excerpt || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, excerpt: e.target.value }))}
              />
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted mb-2">
                  İçerik (TR)
                </p>
                <RichEditor
                  key="editor-tr"
                  content={editing.content || ''}
                  onChange={(c) => setEditing((p) => ({ ...p!, content: c }))}
                />
              </div>
            </>
          ) : (
            <>
              <Input
                label="Başlık (EN)"
                value={editing.title_en || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, title_en: e.target.value }))}
              />
              <Input
                label="Özet (EN)"
                value={editing.excerpt_en || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, excerpt_en: e.target.value }))}
              />
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted mb-2">
                  İçerik (EN)
                </p>
                <RichEditor
                  key="editor-en"
                  content={editing.content_en || ''}
                  onChange={(c) => setEditing((p) => ({ ...p!, content_en: c }))}
                />
              </div>
            </>
          )}

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted mb-2">
              Kapak Görseli
            </p>
            {editing.cover_image && (
              <div className="relative w-full h-48 mb-3 rounded-lg border border-rule overflow-hidden">
                <img
                  src={editing.cover_image}
                  alt="preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setEditing((p) => ({ ...p!, cover_image: '' }))}
                  className="absolute top-2 right-2 inline-flex items-center gap-1 rounded bg-black/75 px-2.5 py-1 text-xs text-white hover:bg-red-700"
                >
                  <X className="w-3.5 h-3.5" /> Kaldır
                </button>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) uploadImage(f)
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="w-full rounded-md border border-dashed border-rule-strong hover:border-accent py-4 font-mono text-xs text-ink-secondary hover:text-accent transition-colors flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Yükleniyor...' : 'Görsel Seç'}
            </button>
          </div>

          <Input
            label="Etiketler (virgülle ayır)"
            placeholder="siber güvenlik, web, linux"
            value={tagsInput}
            onChange={(e) => {
              setTagsInput(e.target.value)
              setEditing((p) => ({
                ...p!,
                tags: e.target.value
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean),
              }))
            }}
          />

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2.5 text-sm text-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={editing.published || false}
                onChange={(e) => setEditing((p) => ({ ...p!, published: e.target.checked }))}
                className="w-4 h-4"
              />
              Yayınla
            </label>
            <label className="flex items-center gap-2.5 text-sm text-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={editing.featured || false}
                onChange={(e) => setEditing((p) => ({ ...p!, featured: e.target.checked }))}
                className="w-4 h-4"
              />
              Öne Çıkar (Ana sayfada göster)
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <Button onClick={save} disabled={loading || uploading}>
              {loading ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              İptal
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 sm:p-8 max-w-5xl">
      <div className="flex items-center justify-between gap-4 mb-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">
            Writing
          </p>
          <h1 className="font-serif text-3xl text-ink">Blog Yazıları</h1>
        </div>
        <Button onClick={() => startEdit(empty(), false)}>
          <Plus className="w-4 h-4" /> Yeni Yazı
        </Button>
      </div>

      <div className="divide-y divide-rule border-y border-rule">
        {posts.map((p) => (
          <div
            key={p.id}
            className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4 min-w-0">
              {p.cover_image ? (
                <img
                  src={p.cover_image}
                  alt={p.title}
                  className="w-12 h-12 rounded-md object-cover border border-rule shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-md border border-rule bg-elevated flex items-center justify-center font-mono text-[10px] text-ink-muted shrink-0">
                  TXT
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-serif text-lg text-ink truncate">{p.title}</p>
                  <span
                    className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                      p.published
                        ? 'text-accent border-accent/40 bg-accent-soft'
                        : 'text-ink-muted border-rule'
                    }`}
                  >
                    {p.published ? 'Yayında' : 'Taslak'}
                  </span>
                  {p.featured && (
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-rule text-ink-secondary">
                      Öne Çıkan
                    </span>
                  )}
                </div>
                <p className="font-mono text-xs text-ink-muted mt-1 truncate">
                  {p.published_at ? formatDate(p.published_at) : '—'} · /blog/{p.slug}
                </p>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button size="sm" variant="ghost" onClick={() => startEdit(p, true)}>
                Düzenle
              </Button>
              <Button size="sm" variant="danger" onClick={() => del(p.id)}>
                Sil
              </Button>
            </div>
          </div>
        ))}
        {posts.length === 0 && (
          <p className="font-mono text-xs text-ink-muted py-10 text-center">
            Henüz yazı yok.
          </p>
        )}
      </div>
    </div>
  )
}
