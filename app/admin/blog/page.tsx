'use client'
import { useEffect, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import dynamic from 'next/dynamic'
import { ChevronDown, ChevronUp, Eye, GripVertical, PenLine, Plus, Upload, X } from 'lucide-react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import AdminModal from '@/components/admin/AdminModal'
import { formatDate, slugify } from '@/lib/utils'
import { sanitizePreviewHtml } from '@/lib/sanitize-client'
import { uploadMediaFile } from '@/lib/upload-client'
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

function reorderList<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list]
  const [moved] = copy.splice(from, 1)
  copy.splice(to, 0, moved)
  return copy
}

export default function AdminBlog() {
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [editing, setEditing] = useState<Partial<BlogPost> | null>(null)
  const [initialSnap, setInitialSnap] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [activeLang, setActiveLang] = useState<'tr' | 'en'>('tr')
  const [previewMode, setPreviewMode] = useState(false)
  const [tagsInput, setTagsInput] = useState('')
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = () =>
    fetch('/api/blog')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setPosts(Array.isArray(d) ? d : []))

  useEffect(() => {
    load()
  }, [])

  const persistOrder = async (nextList: BlogPost[], prevList: BlogPost[]) => {
    const withIndex = nextList.map((item, idx) => ({ ...item, order_index: idx }))
    setPosts(withIndex)
    const res = await fetch('/api/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        table: 'blog_posts',
        items: withIndex.map((p) => ({ id: p.id, order_index: p.order_index })),
      }),
    })
    if (res.ok) {
      toast.success('Yazı sırası kaydedildi')
    } else {
      const err = await res.json().catch(() => ({}))
      setPosts(prevList)
      toast.error(err.error || 'Sıralama kaydedilemedi')
    }
  }

  const moveByIndex = (from: number, to: number) => {
    if (to < 0 || to >= posts.length || from === to) return
    persistOrder(reorderList(posts, from, to), posts)
  }

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) {
      setDragId(null)
      setOverId(null)
      return
    }
    const from = posts.findIndex((p) => p.id === dragId)
    const to = posts.findIndex((p) => p.id === targetId)
    setDragId(null)
    setOverId(null)
    if (from === -1 || to === -1) return
    moveByIndex(from, to)
  }

  const startEdit = (post: Partial<BlogPost>, isExisting: boolean) => {
    setEditing(post)
    setInitialSnap(JSON.stringify(post))
    setTagsInput((post.tags || []).join(', '))
    setSlugTouched(isExisting)
    setActiveLang('tr')
    setPreviewMode(false)
  }

  const uploadImage = async (file: File) => {
    setUploading(true)
    try {
      const publicUrl = await uploadMediaFile(file, 'blog')
      setEditing((p) => ({ ...p!, cover_image: publicUrl }))
      toast.success('Görsel yüklendi')
    } catch (err: any) {
      toast.error(err?.message || 'Görsel yüklenemedi')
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

  return (
    <div className="p-6 sm:p-8 max-w-5xl">
      <div className="flex items-center justify-between gap-4 mb-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">
            Writing
          </p>
          <h1 className="font-display text-3xl font-bold text-ink">Blog Yazıları</h1>
        </div>
        <Button onClick={() => startEdit(empty(), false)}>
          <Plus className="w-4 h-4" /> Yeni Yazı
        </Button>
      </div>
      <p className="text-xs text-ink-muted mb-6">
        Sırayı değiştirmek için satırları tutamaçtan sürükleyip bırakabilir veya okları kullanabilirsin.
      </p>

      <div className="space-y-2.5">
        {posts.map((p, idx) => {
          const isDragging = dragId === p.id
          const isOver = overId === p.id && dragId !== p.id
          return (
            <div
              key={p.id}
              draggable
              onDragStart={(e) => {
                setDragId(p.id)
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(e) => {
                e.preventDefault()
                if (overId !== p.id) setOverId(p.id)
              }}
              onDragLeave={() => {
                if (overId === p.id) setOverId(null)
              }}
              onDrop={(e) => {
                e.preventDefault()
                handleDrop(p.id)
              }}
              onDragEnd={() => {
                setDragId(null)
                setOverId(null)
              }}
              className={`rounded-xl border px-4 py-3.5 bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                isDragging
                  ? 'opacity-45 border-dashed border-accent'
                  : isOver
                    ? 'border-accent ring-2 ring-orange-500/35 bg-accent-soft'
                    : 'border-rule hover:border-rule-strong'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex items-center gap-1 shrink-0">
                  <span
                    title="Sürükle"
                    className="p-1 text-ink-muted hover:text-ink cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <div className="flex flex-col">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveByIndex(idx, idx - 1)}
                      aria-label="Yukarı taşı"
                      className="p-0.5 text-ink-muted hover:text-accent disabled:opacity-25"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === posts.length - 1}
                      onClick={() => moveByIndex(idx, idx + 1)}
                      aria-label="Aşağı taşı"
                      className="p-0.5 text-ink-muted hover:text-accent disabled:opacity-25"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {p.cover_image ? (
                  <img
                    src={p.cover_image}
                    alt={p.title}
                    className="w-12 h-12 rounded-lg object-cover border border-rule shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg border border-rule bg-elevated flex items-center justify-center font-mono text-[10px] text-ink-muted shrink-0">
                    TXT
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display font-semibold text-base text-ink truncate">
                      {p.title}
                    </p>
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
                  <p className="font-mono text-xs text-ink-muted mt-0.5 truncate">
                    {p.published_at ? formatDate(p.published_at) : '—'} · /blog/{p.slug}
                    {(p.views ?? 0) > 0 ? ` · ${p.views} görüntülenme` : ''}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 shrink-0 pl-8 sm:pl-0">
                <Button size="sm" variant="ghost" onClick={() => startEdit(p, true)}>
                  Düzenle
                </Button>
                <Button size="sm" variant="danger" onClick={() => del(p.id)}>
                  Sil
                </Button>
              </div>
            </div>
          )
        })}
        {posts.length === 0 && (
          <p className="font-mono text-xs text-ink-muted py-10 text-center">
            Henüz yazı yok.
          </p>
        )}
      </div>

      <AdminModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        dirty={editing !== null && JSON.stringify(editing) !== initialSnap}
        title={editing?.id ? 'Yazıyı Düzenle' : 'Yeni Yazı'}
        subtitle="Writing"
        size="2xl"
        headerExtra={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border border-rule bg-card p-0.5">
              {(['tr', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setActiveLang(lang)}
                  className={`px-3 py-1 rounded font-mono text-xs transition-colors ${
                    activeLang === lang
                      ? 'bg-orange-600 text-white'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPreviewMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                previewMode
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-rule bg-card text-ink-secondary hover:text-ink'
              }`}
            >
              {previewMode ? (
                <>
                  <PenLine className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Düzenle</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Önizle</span>
                </>
              )}
            </button>
          </div>
        }
        footer={
          <>
            {previewMode && (
              <Button variant="ghost" size="sm" onClick={() => setPreviewMode(false)}>
                Düzenlemeye Dön
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>
              İptal
            </Button>
            <Button onClick={save} disabled={loading || uploading} size="sm">
              {loading ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </>
        }
      >
        {editing &&
          (previewMode ? (
            <div className="space-y-6">
              {(editing.tags || []).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {(editing.tags || []).map((tag) => (
                    <span
                      key={tag}
                      className="font-mono text-xs px-2.5 py-1 rounded-md bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ink leading-tight">
                {(activeLang === 'en' ? editing.title_en || editing.title : editing.title) ||
                  'Başlıksız Yazı'}
              </h2>
              {(activeLang === 'en'
                ? editing.excerpt_en || editing.excerpt
                : editing.excerpt) && (
                <p className="text-base text-ink-secondary leading-relaxed">
                  {activeLang === 'en'
                    ? editing.excerpt_en || editing.excerpt
                    : editing.excerpt}
                </p>
              )}
              {editing.cover_image && (
                <div className="rounded-xl overflow-hidden border border-rule">
                  <img
                    src={editing.cover_image}
                    alt="cover preview"
                    className="w-full h-auto max-h-[360px] object-cover"
                  />
                </div>
              )}
              <div
                className="prose-content pt-4 border-t border-rule"
                dangerouslySetInnerHTML={{
                  __html:
                    sanitizePreviewHtml(
                      activeLang === 'en'
                        ? editing.content_en || editing.content
                        : editing.content
                    ) || '<p>Henüz içerik yazılmadı.</p>',
                }}
              />
            </div>
          ) : (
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
                      key={`editor-tr-${editing.id || 'new'}`}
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
                      key={`editor-en-${editing.id || 'new'}`}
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
                    onChange={(e) =>
                      setEditing((p) => ({ ...p!, published: e.target.checked }))
                    }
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
            </div>
          ))}
      </AdminModal>
    </div>
  )
}
