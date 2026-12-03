'use client'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { ChevronDown, ChevronUp, GripVertical, Plus } from 'lucide-react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import AdminModal from '@/components/admin/AdminModal'
import type { TimelineItem, TimelineType } from '@/lib/supabase'

const TYPE_OPTIONS: { value: TimelineType; label: string }[] = [
  { value: 'education', label: 'Eğitim' },
  { value: 'experience', label: 'Deneyim / Staj' },
  { value: 'certificate', label: 'Sertifika' },
  { value: 'award', label: 'Ödül / Başarı' },
]

const empty = (): Partial<TimelineItem> => ({
  type: 'education',
  title: '',
  title_en: '',
  organization: '',
  organization_en: '',
  period: '',
  description: '',
  description_en: '',
  url: '',
  order_index: 0,
})

function reorderList<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list]
  const [moved] = copy.splice(from, 1)
  copy.splice(to, 0, moved)
  return copy
}

export default function AdminTimeline() {
  const [items, setItems] = useState<TimelineItem[]>([])
  const [missingTable, setMissingTable] = useState(false)
  const [editing, setEditing] = useState<Partial<TimelineItem> | null>(null)
  const [initialSnap, setInitialSnap] = useState('')
  const [loading, setLoading] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  const load = () =>
    fetch('/api/timeline')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => {
        setMissingTable(Boolean(d?.missingTable))
        const list = Array.isArray(d?.items) ? d.items : []
        setItems([...list].sort((a, b) => a.order_index - b.order_index))
      })

  useEffect(() => {
    load()
  }, [])

  const persistOrder = async (nextList: TimelineItem[], prevList: TimelineItem[]) => {
    const withIndex = nextList.map((item, idx) => ({ ...item, order_index: idx }))
    setItems(withIndex)
    const res = await fetch('/api/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        table: 'timeline_items',
        items: withIndex.map((i) => ({ id: i.id, order_index: i.order_index })),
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

  const startEdit = (item: Partial<TimelineItem>) => {
    setEditing(item)
    setInitialSnap(JSON.stringify(item))
  }

  const save = async () => {
    if (!editing?.title?.trim()) {
      toast.error('Başlık zorunlu')
      return
    }
    setLoading(true)
    const isNew = !editing.id
    const url = isNew ? '/api/timeline' : `/api/timeline/${editing.id}`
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
      toast.success(isNew ? 'Eklendi' : 'Güncellendi')
      setEditing(null)
      load()
    } else {
      const err = await res.json().catch(() => ({}))
      toast.error(err.error || 'Hata oluştu')
    }
    setLoading(false)
  }

  const del = async (id: string) => {
    if (!confirm('Bu kaydı silmek istediğinden emin misin?')) return
    const res = await fetch(`/api/timeline/${id}`, { method: 'DELETE' })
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
            Journey
          </p>
          <h1 className="font-display text-3xl font-bold text-ink">
            Eğitim, Deneyim & Sertifikalar
          </h1>
        </div>
        <Button onClick={() => startEdit(empty())} disabled={missingTable}>
          <Plus className="w-4 h-4" /> Yeni Ekle
        </Button>
      </div>
      <p className="text-xs text-ink-muted mb-6">
        Hakkımda ve /resume sayfasında görünecek kayıtları sürükleyip sıralayabilirsin.
      </p>

      {missingTable && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-5 mb-6 text-sm text-amber-700 dark:text-amber-300">
          `timeline_items` tablosu henüz Supabase veritabanında oluşturulmamış. Verdiğim SQL
          kodunu Supabase SQL Editor&apos;da çalıştırdığında burası aktif olur.
        </div>
      )}

      <div className="space-y-2.5">
        {items.map((item, idx) => {
          const isDragging = dragId === item.id
          const isOver = overId === item.id && dragId !== item.id
          const typeLabel =
            TYPE_OPTIONS.find((t) => t.value === item.type)?.label || item.type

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
                      {typeLabel}
                    </span>
                    <p className="font-display font-semibold text-base text-ink truncate">
                      {item.title}
                    </p>
                  </div>
                  <p className="font-mono text-xs text-ink-muted mt-0.5 truncate">
                    {[item.organization, item.period].filter(Boolean).join(' · ')}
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
            Henüz kayıt yok.
          </p>
        )}
      </div>

      <AdminModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        dirty={editing !== null && JSON.stringify(editing) !== initialSnap}
        title={editing?.id ? 'Kaydı Düzenle' : 'Yeni Timeline Kaydı'}
        subtitle="Journey"
        size="lg"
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
              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  Tür
                </label>
                <select
                  value={editing.type || 'education'}
                  onChange={(e) =>
                    setEditing((p) => ({ ...p!, type: e.target.value as TimelineType }))
                  }
                  className="w-full rounded-md bg-card border border-rule-strong text-ink px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                >
                  {TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Dönem / Tarih"
                value={editing.period || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, period: e.target.value }))}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Başlık (TR)"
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
                label="Kurum / Okul (TR)"
                value={editing.organization || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, organization: e.target.value }))}
              />
              <Input
                label="Kurum / Okul (EN)"
                value={editing.organization_en || ''}
                onChange={(e) =>
                  setEditing((p) => ({ ...p!, organization_en: e.target.value }))
                }
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Textarea
                label="Açıklama (TR)"
                value={editing.description || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, description: e.target.value }))}
                className="min-h-[90px]"
              />
              <Textarea
                label="Açıklama (EN)"
                value={editing.description_en || ''}
                onChange={(e) => setEditing((p) => ({ ...p!, description_en: e.target.value }))}
                className="min-h-[90px]"
              />
            </div>

            <Input
              label="Sertifika / Bağlantı URL (Opsiyonel)"
              value={editing.url || ''}
              onChange={(e) => setEditing((p) => ({ ...p!, url: e.target.value }))}
            />
          </div>
        )}
      </AdminModal>
    </div>
  )
}
