'use client'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { ChevronDown, ChevronUp, GripVertical, Plus } from 'lucide-react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import AdminModal from '@/components/admin/AdminModal'
import type { Publication, PublicationStatus } from '@/lib/supabase'

const STATUS_OPTIONS: { value: PublicationStatus; label: string }[] = [
  { value: 'published', label: 'Yayınlandı' },
  { value: 'accepted', label: 'Kabul Edildi' },
  { value: 'preprint', label: 'Preprint' },
  { value: 'under_review', label: 'İncelemede' },
]

const empty = (): Partial<Publication> => ({
  title: '',
  title_en: '',
  authors: '',
  venue: '',
  year: String(new Date().getFullYear()),
  status: 'published',
  abstract: '',
  abstract_en: '',
  doi: '',
  url: '',
  pdf_url: '',
  tags: [],
  featured: true,
  order_index: 0,
})

function reorderList<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list]
  const [moved] = copy.splice(from, 1)
  copy.splice(to, 0, moved)
  return copy
}

export default function AdminPublications() {
  const [items, setItems] = useState<Publication[]>([])
  const [missingTable, setMissingTable] = useState(false)
  const [editing, setEditing] = useState<Partial<Publication> | null>(null)
  const [initialSnap, setInitialSnap] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  const load = () =>
    fetch('/api/publications')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => {
        setMissingTable(Boolean(d?.missingTable))
        const list = Array.isArray(d?.items) ? d.items : []
        setItems([...list].sort((a, b) => a.order_index - b.order_index))
      })

  useEffect(() => {
    load()
  }, [])

  const startEdit = (pub: Partial<Publication>) => {
    setEditing(pub)
    setInitialSnap(JSON.stringify(pub))
    setTagsInput((pub.tags || []).join(', '))
  }

  const persistOrder = async (nextList: Publication[], prevList: Publication[]) => {
    const indexed = nextList.map((item, idx) => ({ ...item, order_index: idx }))
    setItems(indexed)
    const res = await fetch('/api/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        table: 'publications',
        items: indexed.map((i) => ({ id: i.id, order_index: i.order_index })),
      }),
    })
    if (res.ok) toast.success('Sıralama kaydedildi')
    else {
      setItems(prevList)
      toast.error('Sıralama kaydedilemedi')
    }
  }

  const moveByIndex = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return
    persistOrder(reorderList(items, from, to), items)
  }

  const handleDrop = (targetId: string) => {
    if (!dragId || dragId === targetId) {
      setDragId(null)
      setOverId(null)
      return
    }
    const from = items.findIndex((i) => i.id === dragId)
    const to = items.findIndex((i) => i.id === targetId)
    setDragId(null)
    setOverId(null)
    if (from === -1 || to === -1) return
    moveByIndex(from, to)
  }

  const save = async () => {
    if (!editing?.title?.trim()) {
      toast.error('Başlık zorunlu')
      return
    }
    setLoading(true)
    const isNew = !editing.id
    const url = isNew ? '/api/publications' : `/api/publications/${editing.id}`
    const payload = {
      ...editing,
      order_index: isNew ? items.length : editing.order_index ?? 0,
    }
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (res.ok) {
      toast.success(isNew ? 'Yayın eklendi' : 'Güncellendi')
      setEditing(null)
      load()
    } else {
      const err = await res.json().catch(() => ({}))
      toast.error(err.error || 'Hata oluştu')
    }
    setLoading(false)
  }

  const del = async (id: string) => {
    if (!confirm('Bu yayını silmek istediğinden emin misin?')) return
    const res = await fetch(`/api/publications/${id}`, { method: 'DELETE' })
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
            Research
          </p>
          <h1 className="font-display text-3xl font-bold text-ink">
            Yayınlar (Publications)
          </h1>
        </div>
        <Button onClick={() => startEdit(empty())} disabled={missingTable}>
          <Plus className="w-4 h-4" /> Yeni Yayın
        </Button>
      </div>
      <p className="text-xs text-ink-muted mb-6">
        Hiç kayıt yokken ana sitede bu bölüm tamamen gizli kalır; makale eklediğinde otomatik
        olarak görünür hale gelir.
      </p>

      {missingTable && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-5 mb-6 text-sm text-amber-700 dark:text-amber-300">
          `publications` tablosu henüz Supabase veritabanında oluşturulmamış. Verdiğim SQL
          kodunu Supabase SQL Editor&apos;da çalıştırdığında burası aktif olur.
        </div>
      )}

      <div className="space-y-2.5">
        {items.map((item, idx) => {
          const isDragging = dragId === item.id
          const isOver = overId === item.id && dragId !== item.id
          const statusLabel =
            STATUS_OPTIONS.find((s) => s.value === item.status)?.label || item.status

          return (
            <div
              key={item.id}
              draggable
              onDragStart={(e) => {
                setDragId(item.id)
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(e) => {
                e.preventDefault()
                if (overId !== item.id) setOverId(item.id)
              }}
              onDragLeave={() => {
                if (overId === item.id) setOverId(null)
              }}
              onDrop={(e) => {
                e.preventDefault()
                handleDrop(item.id)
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
                  <span className="p-1 text-ink-muted hover:text-ink cursor-grab active:cursor-grabbing">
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
                      disabled={idx === items.length - 1}
                      onClick={() => moveByIndex(idx, idx + 1)}
                      aria-label="Aşağı taşı"
                      className="p-0.5 text-ink-muted hover:text-accent disabled:opacity-25"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-accent/40 bg-accent-soft text-accent">
                      {statusLabel}
                    </span>
                    {item.featured && (
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-rule text-ink-muted">
                        Öne Çıkan
                      </span>
                    )}
                    <p className="font-display font-semibold text-base text-ink truncate">
                      {item.title}
                    </p>
                  </div>
                  <p className="font-mono text-xs text-ink-muted mt-0.5 truncate">
                    {[item.venue, item.year, item.authors].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 shrink-0 pl-8 sm:pl-0">
                <Button size="sm" variant="ghost" onClick={() => startEdit(item)}>
                  Düzenle
                </Button>
                <Button size="sm" variant="danger" onClick={() => del(item.id)}>
                  Sil
                </Button>
              </div>
            </div>
          )
        })}
        {!missingTable && items.length === 0 && (
          <p className="font-mono text-xs text-ink-muted py-10 text-center">
            Henüz yayın yok — ilk makalen çıktığında buradan ekleyebilirsin.
          </p>
        )}
      </div>

      <AdminModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        dirty={editing !== null && JSON.stringify(editing) !== initialSnap}
        title={editing?.id ? 'Yayını Düzenle' : 'Yeni Yayın'}
        subtitle="Publication"
        size="xl"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>
              İptal
            </Button>
            <Button onClick={save} disabled={loading} size="sm">
              {loading ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Başlık (TR / Orijinal)"
                value={editing.title || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, title: e.target.value }))}
              />
              <Input
                label="Başlık (EN)"
                value={editing.title_en || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, title_en: e.target.value }))}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Yazarlar"
                value={editing.authors || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, authors: e.target.value }))}
              />
              <Input
                label="Dergi / Konferans (Venue)"
                value={editing.venue || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, venue: e.target.value }))}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Yıl"
                value={editing.year || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, year: e.target.value }))}
              />
              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  Durum
                </label>
                <select
                  value={editing.status || 'published'}
                  onChange={(e) =>
                    setEditing((p) => ({
                      ...p!,
                      status: e.target.value as PublicationStatus,
                    }))
                  }
                  className="w-full rounded-md bg-card border border-rule-strong text-ink px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Textarea
                label="Özet / Abstract (TR)"
                value={editing.abstract || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, abstract: e.target.value }))}
                className="min-h-[95px]"
              />
              <Textarea
                label="Özet / Abstract (EN)"
                value={editing.abstract_en || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, abstract_en: e.target.value }))}
                className="min-h-[95px]"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <Input
                label="DOI"
                value={editing.doi || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, doi: e.target.value }))}
              />
              <Input
                label="Makale URL"
                value={editing.url || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, url: e.target.value }))}
              />
              <Input
                label="PDF URL"
                value={editing.pdf_url || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, pdf_url: e.target.value }))}
              />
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

            <label className="flex items-center gap-2.5 text-sm text-ink-secondary cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={editing.featured || false}
                onChange={(e) => setEditing((p) => ({ ...p!, featured: e.target.checked }))}
                className="w-4 h-4"
              />
              Ana sayfada öne çıkar
            </label>
          </div>
        )}
      </AdminModal>
    </div>
  )
}
