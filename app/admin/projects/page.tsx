'use client'
import { useEffect, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import { ArrowLeft, Plus, Upload, X } from 'lucide-react'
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
  featured: false,
  order_index: 0,
})

export default function AdminProjects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [editing, setEditing] = useState<Partial<Project> | null>(null)
  const [slugTouched, setSlugTouched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [techInput, setTechInput] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const load = () =>
    fetch('/api/projects')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setProjects(Array.isArray(d) ? d : []))

  useEffect(() => {
    load()
  }, [])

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

        <h1 className="font-serif text-3xl text-ink mb-8">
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
              {uploading ? 'Yükleniyor...' : 'Görsel Seç'}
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
      <div className="flex items-center justify-between gap-4 mb-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">
            Selected Work
          </p>
          <h1 className="font-serif text-3xl text-ink">Projeler</h1>
        </div>
        <Button onClick={() => startEdit(empty(), false)}>
          <Plus className="w-4 h-4" /> Yeni Proje
        </Button>
      </div>

      <div className="divide-y divide-rule border-y border-rule">
        {projects.map((p) => (
          <div
            key={p.id}
            className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4 min-w-0">
              {p.image_url ? (
                <img
                  src={p.image_url}
                  alt={p.title}
                  className="w-12 h-12 rounded-md object-cover border border-rule shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-md border border-rule bg-elevated flex items-center justify-center font-mono text-[10px] text-ink-muted shrink-0">
                  IMG
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-serif text-lg text-ink truncate">{p.title}</p>
                  {p.featured && (
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-accent/40 bg-accent-soft text-accent">
                      Öne Çıkan
                    </span>
                  )}
                </div>
                <p className="font-mono text-xs text-ink-muted mt-1 truncate">
                  {(p.tech_stack || []).join(' · ')}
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
        {projects.length === 0 && (
          <p className="font-mono text-xs text-ink-muted py-10 text-center">
            Henüz proje yok.
          </p>
        )}
      </div>
    </div>
  )
}
