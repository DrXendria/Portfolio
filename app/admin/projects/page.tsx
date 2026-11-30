'use client'
import { useEffect, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import { ArrowLeft, ChevronDown, ChevronUp, GripVertical, Plus, Upload, X } from 'lucide-react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import { slugify } from '@/lib/utils'
import { createBrowserSupabase } from '@/lib/supabase-browser'
import type { Project } from '@/lib/supabase'

const empty = (): Partial<Project> => ({
  slug: '',
  title: '',
  title_en: '',
  description: '',
  description_en: '',
  long_description: '',
  long_description_en: '',
  tech_stack: [],
  live_url: '',
  github_url: '',
  image_url: '',
  gallery: [],
  featured: false,
  order_index: 0,
})

function reorderList<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list]
  const [moved] = copy.splice(from, 1)
  copy.splice(to, 0, moved)
  return copy
}

export default function AdminProjects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [editing, setEditing] = useState<Partial<Project> | null>(null)
  const [slugTouched, setSlugTouched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [techInput, setTechInput] = useState('')
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)

  const load = () =>
    fetch('/api/projects')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) =>
        setProjects(
          Array.isArray(d) ? [...d].sort((a, b) => a.order_index - b.order_index) : []
        )
      )

  useEffect(() => {
    load()
  }, [])

  const persistOrder = async (nextList: Project[], prevList: Project[]) => {
    const withIndex = nextList.map((item, idx) => ({ ...item, order_index: idx }))
    setProjects(withIndex)
    const res = await fetch('/api/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        table: 'projects',
        items: withIndex.map((p) => ({ id: p.id, order_index: p.order_index })),
      }),
    })
    if (res.ok) {
      toast.success('Sıralama kaydedildi')
    } else {
      setProjects(prevList)
      toast.error('Sıralama kaydedilemedi')
    }
  }

  const moveByIndex = (from: number, to: number) => {
    if (to < 0 || to >= projects.length || from === to) return
    const prev = projects
    persistOrder(reorderList(projects, from, to), prev)
  }

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) {
      setDragId(null)
      setOverId(null)
      return
    }
    const from = projects.findIndex((p) => p.id === dragId)
    const to = projects.findIndex((p) => p.id === targetId)
    setDragId(null)
    setOverId(null)
    if (from === -1 || to === -1) return
    moveByIndex(from, to)
  }

  const startEdit = (project: Partial<Project>, isExisting: boolean) => {
    setEditing(project)
    setTechInput((project.tech_stack || []).join(', '))
    setSlugTouched(isExisting)
  }

  const uploadImage = async (file: File) => {
    setUploading(true)
    try {
      const supabase = createBrowserSupabase()
      const ext = file.name.split('.').pop() || 'png'
      const fileName = `projects/${Date.now()}.${ext}`
      const { error } = await supabase.storage
        .from('images')
        .upload(fileName, file, { upsert: true })
      if (error) throw error
      const { data } = supabase.storage.from('images').getPublicUrl(fileName)
      setEditing((p) => ({ ...p!, image_url: data.publicUrl }))
      toast.success('Görsel yüklendi')
    } catch {
      toast.error('Görsel yüklenemedi')
    }
    setUploading(false)
  }

  const uploadGalleryImages = async (files: FileList) => {
    setUploading(true)
    try {
      const supabase = createBrowserSupabase()
      const uploadedUrls: string[] = []
      for (const file of Array.from(files)) {
        const ext = file.name.split('.').pop() || 'png'
        const fileName = `projects/gallery-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`
        const { error } = await supabase.storage
          .from('images')
          .upload(fileName, file, { upsert: true })
        if (error) throw error
        const { data } = supabase.storage.from('images').getPublicUrl(fileName)
        uploadedUrls.push(data.publicUrl)
      }
      setEditing((p) => ({
        ...p!,
        gallery: [...(p?.gallery || []), ...uploadedUrls],
      }))
      toast.success(`${uploadedUrls.length} galeri görseli yüklendi`)
    } catch {
      toast.error('Galeri görseli yüklenemedi')
    }
    setUploading(false)
  }

  const save = async () => {
    if (!editing?.title?.trim()) {
      toast.error('Proje başlığı zorunlu')
      return
    }
    setLoading(true)
    const isNew = !editing.id
    const url = isNew ? '/api/projects' : `/api/projects/${editing.id}`
    const payload = {
      ...editing,
      slug: editing.slug?.trim() || slugify(editing.title),
      order_index: isNew ? projects.length : editing.order_index ?? 0,
    }
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (res.ok) {
      toast.success(isNew ? 'Proje eklendi' : 'Güncellendi')
      setEditing(null)
      load()
    } else {
      toast.error('Hata oluştu')
    }
    setLoading(false)
  }

  const del = async (id: string) => {
    if (!confirm('Bu projeyi silmek istediğinden emin misin?')) return
    const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Silindi')
      load()
    } else {
      toast.error('Silinemedi')
    }
  }

  if (editing !== null) {
    return (
      <div className="p-6 sm:p-8 max-w-2xl">
        <button
          type="button"
          onClick={() => setEditing(null)}
          className="inline-flex items-center gap-2 font-mono text-xs text-ink-muted hover:text-accent mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Geri
        </button>

        <h1 className="font-display text-3xl font-bold text-ink mb-8">
          {editing.id ? 'Projeyi Düzenle' : 'Yeni Proje'}
        </h1>

        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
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
              label="Başlık (EN)"
              value={editing.title_en || ''}
              onChange={(e) => setEditing((p) => ({ ...p!, title_en: e.target.value }))}
            />
          </div>

          <Input
            label="Slug (URL)"
            value={editing.slug || ''}
            onChange={(e) => {
              setSlugTouched(true)
              setEditing((p) => ({ ...p!, slug: e.target.value }))
            }}
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <Textarea
              label="Kısa Açıklama (TR)"
              value={editing.description || ''}
              onChange={(e) => setEditing((p) => ({ ...p!, description: e.target.value }))}
              className="min-h-[84px]"
            />
            <Textarea
              label="Kısa Açıklama (EN)"
              value={editing.description_en || ''}
              onChange={(e) => setEditing((p) => ({ ...p!, description_en: e.target.value }))}
              className="min-h-[84px]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Textarea
              label="Uzun Açıklama (TR)"
              value={editing.long_description || ''}
              onChange={(e) => setEditing((p) => ({ ...p!, long_description: e.target.value }))}
            />
            <Textarea
              label="Uzun Açıklama (EN)"
              value={editing.long_description_en || ''}
              onChange={(e) =>
                setEditing((p) => ({ ...p!, long_description_en: e.target.value }))
              }
            />
          </div>

          <Input
            label="Teknolojiler (virgülle ayır)"
            placeholder="Next.js, TypeScript, Supabase"
            value={techInput}
            onChange={(e) => {
              setTechInput(e.target.value)
              setEditing((p) => ({
                ...p!,
                tech_stack: e.target.value
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean),
              }))
            }}
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Canlı URL"
              placeholder="https://..."
              value={editing.live_url || ''}
              onChange={(e) => setEditing((p) => ({ ...p!, live_url: e.target.value }))}
            />
            <Input
              label="GitHub URL"
              placeholder="https://github.com/..."
              value={editing.github_url || ''}
              onChange={(e) => setEditing((p) => ({ ...p!, github_url: e.target.value }))}
            />
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted mb-2">
              Proje Görseli
            </p>
            {editing.image_url && (
              <div className="relative w-full h-44 mb-3 rounded-lg border border-rule overflow-hidden">
                <img
                  src={editing.image_url}
                  alt="preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setEditing((p) => ({ ...p!, image_url: '' }))}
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
              {uploading ? 'Yükleniyor...' : 'Kapak Görseli Seç'}
            </button>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted mb-2">
              Ekran Görüntüleri / Galeri (Çoklu Seçim)
            </p>
            {(editing.gallery || []).length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3">
                {(editing.gallery || []).map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative aspect-[16/10] rounded-lg border border-rule overflow-hidden"
                  >
                    <img src={url} alt={`gallery-${idx}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setEditing((p) => ({
                          ...p!,
                          gallery: (p?.gallery || []).filter((_, i) => i !== idx),
                        }))
                      }
                      className="absolute top-1.5 right-1.5 rounded bg-black/75 p-1 text-white hover:bg-red-700"
                      aria-label="Görseli kaldır"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  uploadGalleryImages(e.target.files)
                  e.target.value = ''
                }
              }}
            />
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              disabled={uploading}
              className="w-full rounded-md border border-dashed border-rule-strong hover:border-cyan-500/60 py-3 font-mono text-xs text-ink-secondary hover:text-cyan-500 transition-colors flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Yükleniyor...' : '+ Galeriye Görsel Ekle'}
            </button>
          </div>

          <div className="flex flex-wrap items-end gap-6">
            <div className="w-28">
              <Input
                label="Sıra"
                type="number"
                value={editing.order_index ?? 0}
                onChange={(e) =>
                  setEditing((p) => ({ ...p!, order_index: Number(e.target.value) }))
                }
              />
            </div>
            <label className="flex items-center gap-2.5 text-sm text-ink-secondary cursor-pointer pb-2.5">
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
      <div className="flex items-center justify-between gap-4 mb-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">
            Selected Work
          </p>
          <h1 className="font-display text-3xl font-bold text-ink">Projeler</h1>
        </div>
        <Button onClick={() => startEdit(empty(), false)}>
          <Plus className="w-4 h-4" /> Yeni Proje
        </Button>
      </div>
      <p className="text-xs text-ink-muted mb-6">
        Sırayı değiştirmek için satırları tutamaçtan sürükleyip bırakabilir veya okları kullanabilirsin.
      </p>

      <div className="space-y-2.5">
        {projects.map((p, idx) => {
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
                      disabled={idx === projects.length - 1}
                      onClick={() => moveByIndex(idx, idx + 1)}
                      aria-label="Aşağı taşı"
                      className="p-0.5 text-ink-muted hover:text-accent disabled:opacity-25"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {p.image_url ? (
                  <img
                    src={p.image_url}
                    alt={p.title}
                    className="w-12 h-12 rounded-lg object-cover border border-rule shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg border border-rule bg-elevated flex items-center justify-center font-mono text-[10px] text-ink-muted shrink-0">
                    IMG
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-display font-semibold text-base text-ink truncate">
                      {p.title}
                    </p>
                    {p.featured && (
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-accent/40 bg-accent-soft text-accent">
                        Öne Çıkan
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-xs text-ink-muted mt-0.5 truncate">
                    {(p.tech_stack || []).join(' · ')}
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
        {projects.length === 0 && (
          <p className="font-mono text-xs text-ink-muted py-10 text-center">
            Henüz proje yok.
          </p>
        )}
      </div>
    </div>
  )
}
