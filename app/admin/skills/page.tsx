'use client'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { ChevronDown, ChevronUp, GripVertical, Plus } from 'lucide-react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import type { Skill, SkillCategory } from '@/lib/supabase'

const emptyCategory = (): Partial<SkillCategory> => ({
  name: '',
  name_en: '',
  icon: '',
  featured: false,
  order_index: 0,
})

const emptySkill = (category_id: string): Partial<Skill> => ({
  name: '',
  name_en: '',
  category_id,
  level: 80,
  order_index: 0,
  featured: false,
})

function reorderList<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list]
  const [moved] = copy.splice(from, 1)
  copy.splice(to, 0, moved)
  return copy
}

export default function AdminSkills() {
  const [categories, setCategories] = useState<SkillCategory[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [editingCat, setEditingCat] = useState<Partial<SkillCategory> | null>(null)
  const [editingSkill, setEditingSkill] = useState<Partial<Skill> | null>(null)
  const [loading, setLoading] = useState(false)

  // Drag states (kept separate for categories vs skills)
  const [dragCatId, setDragCatId] = useState<string | null>(null)
  const [overCatId, setOverCatId] = useState<string | null>(null)
  const [dragSkill, setDragSkill] = useState<{ id: string; categoryId: string } | null>(null)
  const [overSkillId, setOverSkillId] = useState<string | null>(null)

  const loadCategories = async () => {
    const r = await fetch('/api/skill-categories')
    const data = r.ok ? await r.json() : []
    setCategories(
      Array.isArray(data) ? [...data].sort((a, b) => a.order_index - b.order_index) : []
    )
  }
  const loadSkills = async () => {
    const r = await fetch('/api/skills')
    const data = r.ok ? await r.json() : []
    setSkills(
      Array.isArray(data) ? [...data].sort((a, b) => a.order_index - b.order_index) : []
    )
  }

  useEffect(() => {
    loadCategories()
    loadSkills()
  }, [])

  const persistCategoryOrder = async (
    nextCats: SkillCategory[],
    prevCats: SkillCategory[]
  ) => {
    const indexed = nextCats.map((c, idx) => ({ ...c, order_index: idx }))
    setCategories(indexed)
    const res = await fetch('/api/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        table: 'skill_categories',
        items: indexed.map((c) => ({ id: c.id, order_index: c.order_index })),
      }),
    })
    if (res.ok) {
      toast.success('Kategori sırası kaydedildi')
    } else {
      setCategories(prevCats)
      toast.error('Sıralama kaydedilemedi')
    }
  }

  const moveCategory = (from: number, to: number) => {
    if (to < 0 || to >= categories.length || from === to) return
    const prev = categories
    persistCategoryOrder(reorderList(categories, from, to), prev)
  }

  const dropCategory = (targetId: string) => {
    if (!dragCatId || dragCatId === targetId) {
      setDragCatId(null)
      setOverCatId(null)
      return
    }
    const from = categories.findIndex((c) => c.id === dragCatId)
    const to = categories.findIndex((c) => c.id === targetId)
    setDragCatId(null)
    setOverCatId(null)
    if (from === -1 || to === -1) return
    moveCategory(from, to)
  }

  const persistSkillsOrder = async (
    categoryId: string,
    reorderedCatSkills: Skill[],
    prevAllSkills: Skill[]
  ) => {
    const indexedCat = reorderedCatSkills.map((s, idx) => ({ ...s, order_index: idx }))
    const otherSkills = prevAllSkills.filter((s) => s.category_id !== categoryId)
    setSkills([...otherSkills, ...indexedCat])

    const res = await fetch('/api/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        table: 'skills',
        items: indexedCat.map((s) => ({ id: s.id, order_index: s.order_index })),
      }),
    })
    if (res.ok) {
      toast.success('Yetenek sırası kaydedildi')
    } else {
      setSkills(prevAllSkills)
      toast.error('Sıralama kaydedilemedi')
    }
  }

  const moveSkill = (categoryId: string, catSkills: Skill[], from: number, to: number) => {
    if (to < 0 || to >= catSkills.length || from === to) return
    persistSkillsOrder(categoryId, reorderList(catSkills, from, to), skills)
  }

  const dropSkill = (categoryId: string, catSkills: Skill[], targetId: string) => {
    if (!dragSkill || dragSkill.categoryId !== categoryId || dragSkill.id === targetId) {
      setDragSkill(null)
      setOverSkillId(null)
      return
    }
    const from = catSkills.findIndex((s) => s.id === dragSkill.id)
    const to = catSkills.findIndex((s) => s.id === targetId)
    setDragSkill(null)
    setOverSkillId(null)
    if (from === -1 || to === -1) return
    moveSkill(categoryId, catSkills, from, to)
  }

  const saveCategory = async () => {
    if (!editingCat?.name?.trim()) {
      toast.error('Kategori adı zorunlu')
      return
    }
    setLoading(true)
    const isNew = !editingCat.id
    const url = isNew ? '/api/skill-categories' : `/api/skill-categories/${editingCat.id}`
    const payload = {
      ...editingCat,
      order_index: isNew ? categories.length : editingCat.order_index ?? 0,
    }
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (res.ok) {
      toast.success(isNew ? 'Kategori eklendi' : 'Güncellendi')
      setEditingCat(null)
      loadCategories()
    } else {
      toast.error('Hata oluştu')
    }
    setLoading(false)
  }

  const deleteCategory = async (id: string) => {
    if (!confirm('Bu kategoriyi ve altındaki tüm yetenekleri silmek istediğinden emin misin?'))
      return
    const res = await fetch(`/api/skill-categories/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Silindi')
      loadCategories()
      loadSkills()
    } else {
      toast.error('Silinemedi')
    }
  }

  const saveSkill = async () => {
    if (!editingSkill?.name?.trim() || !editingSkill.category_id) {
      toast.error('İsim ve kategori zorunlu')
      return
    }
    setLoading(true)
    const isNew = !editingSkill.id
    const url = isNew ? '/api/skills' : `/api/skills/${editingSkill.id}`
    const catCount = skills.filter((s) => s.category_id === editingSkill.category_id).length
    const payload = {
      ...editingSkill,
      order_index: isNew ? catCount : editingSkill.order_index ?? 0,
    }
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (res.ok) {
      if (editingSkill.featured && editingSkill.category_id) {
        await fetch(`/api/skill-categories/${editingSkill.category_id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ featured: true }),
        })
        await loadCategories()
      }
      toast.success(isNew ? 'Yetenek eklendi' : 'Güncellendi')
      setEditingSkill(null)
      await loadSkills()
    } else {
      toast.error('Hata oluştu')
    }
    setLoading(false)
  }

  const deleteSkill = async (id: string) => {
    const res = await fetch(`/api/skills/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Silindi')
      loadSkills()
    } else {
      toast.error('Silinemedi')
    }
  }

  return (
    <div className="p-6 sm:p-8 max-w-5xl">
      <div className="flex items-center justify-between gap-4 mb-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">
            Capabilities
          </p>
          <h1 className="font-display text-3xl font-bold text-ink">Yetenekler</h1>
        </div>
        <Button onClick={() => setEditingCat(emptyCategory())}>
          <Plus className="w-4 h-4" /> Yeni Kategori
        </Button>
      </div>
      <p className="text-xs text-ink-muted mb-6">
        Hem kategorileri hem de kategori içindeki yetenekleri tutamaçtan sürükleyip sıralayabilirsin.
      </p>

      {editingCat !== null && (
        <div className="rounded-xl border border-rule-strong bg-card p-6 mb-8">
          <h2 className="font-display text-xl font-bold text-ink mb-4">
            {editingCat.id ? 'Kategori Düzenle' : 'Yeni Kategori'}
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <Input
              label="Kategori Adı (TR)"
              value={editingCat.name || ''}
              onChange={(e) => setEditingCat((p) => ({ ...p!, name: e.target.value }))}
            />
            <Input
              label="Kategori Adı (EN)"
              value={editingCat.name_en || ''}
              onChange={(e) => setEditingCat((p) => ({ ...p!, name_en: e.target.value }))}
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-4 mb-5">
            <Input
              label="Sıra"
              type="number"
              value={editingCat.order_index ?? 0}
              onChange={(e) =>
                setEditingCat((p) => ({ ...p!, order_index: Number(e.target.value) }))
              }
            />
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2.5 text-sm text-ink-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingCat.featured || false}
                  onChange={(e) =>
                    setEditingCat((p) => ({ ...p!, featured: e.target.checked }))
                  }
                  className="w-4 h-4"
                />
                Öne Çıkar
              </label>
            </div>
          </div>
          <div className="flex gap-2.5">
            <Button onClick={saveCategory} disabled={loading} size="sm">
              {loading ? '...' : 'Kaydet'}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setEditingCat(null)}>
              İptal
            </Button>
          </div>
        </div>
      )}

      {editingSkill !== null && (
        <div className="rounded-xl border border-rule-strong bg-card p-6 mb-8">
          <h2 className="font-display text-xl font-bold text-ink mb-4">
            {editingSkill.id ? 'Yetenek Düzenle' : 'Yeni Yetenek'}
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <Input
              label="İsim (TR)"
              value={editingSkill.name || ''}
              onChange={(e) => setEditingSkill((p) => ({ ...p!, name: e.target.value }))}
            />
            <Input
              label="İsim (EN)"
              value={editingSkill.name_en || ''}
              onChange={(e) => setEditingSkill((p) => ({ ...p!, name_en: e.target.value }))}
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-4 mb-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                Kategori
              </label>
              <select
                className="w-full rounded-md bg-card border border-rule-strong text-ink px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                value={editingSkill.category_id || ''}
                onChange={(e) =>
                  setEditingSkill((p) => ({ ...p!, category_id: e.target.value }))
                }
              >
                <option value="">Seç...</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Seviye (0-100)"
              type="number"
              min={0}
              max={100}
              value={editingSkill.level ?? 80}
              onChange={(e) =>
                setEditingSkill((p) => ({ ...p!, level: Number(e.target.value) }))
              }
            />
            <Input
              label="Sıra"
              type="number"
              value={editingSkill.order_index ?? 0}
              onChange={(e) =>
                setEditingSkill((p) => ({ ...p!, order_index: Number(e.target.value) }))
              }
            />
          </div>
          <label className="flex items-center gap-2.5 text-sm text-ink-secondary cursor-pointer mb-5">
            <input
              type="checkbox"
              checked={editingSkill.featured || false}
              onChange={(e) =>
                setEditingSkill((p) => ({ ...p!, featured: e.target.checked }))
              }
              className="w-4 h-4"
            />
            Öne Çıkar (Ana sayfada göster)
          </label>
          <div className="flex gap-2.5">
            <Button onClick={saveSkill} disabled={loading} size="sm">
              {loading ? '...' : 'Kaydet'}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setEditingSkill(null)}>
              İptal
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-5">
        {categories.map((cat, catIdx) => {
          const catSkills = skills
            .filter((s) => s.category_id === cat.id)
            .sort((a, b) => a.order_index - b.order_index)
          const isCatDragging = dragCatId === cat.id
          const isCatOver = overCatId === cat.id && dragCatId && dragCatId !== cat.id

          return (
            <div
              key={cat.id}
              draggable
              onDragStart={(e) => {
                if (dragSkill) return
                setDragCatId(cat.id)
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(e) => {
                if (!dragCatId) return
                e.preventDefault()
                if (overCatId !== cat.id) setOverCatId(cat.id)
              }}
              onDragLeave={() => {
                if (overCatId === cat.id) setOverCatId(null)
              }}
              onDrop={(e) => {
                if (!dragCatId) return
                e.preventDefault()
                dropCategory(cat.id)
              }}
              onDragEnd={() => {
                setDragCatId(null)
                setOverCatId(null)
              }}
              className={`rounded-xl border bg-card overflow-hidden transition-all ${
                isCatDragging
                  ? 'opacity-45 border-dashed border-accent'
                  : isCatOver
                    ? 'border-accent ring-2 ring-orange-500/35'
                    : 'border-rule'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-b border-rule bg-elevated/35">
                <div className="flex items-center gap-2">
                  <span
                    title="Kategoriyi sürükle"
                    className="p-1 text-ink-muted hover:text-ink cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <div className="flex flex-col mr-1">
                    <button
                      type="button"
                      disabled={catIdx === 0}
                      onClick={() => moveCategory(catIdx, catIdx - 1)}
                      aria-label="Kategoriyi yukarı taşı"
                      className="p-0.5 text-ink-muted hover:text-accent disabled:opacity-25"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={catIdx === categories.length - 1}
                      onClick={() => moveCategory(catIdx, catIdx + 1)}
                      aria-label="Kategoriyi aşağı taşı"
                      className="p-0.5 text-ink-muted hover:text-accent disabled:opacity-25"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="font-display font-bold text-base text-ink">{cat.name}</span>
                  {cat.name_en && (
                    <span className="font-mono text-xs text-ink-muted">/ {cat.name_en}</span>
                  )}
                  {cat.featured && (
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-accent/40 bg-accent-soft text-accent">
                      Öne Çıkan
                    </span>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={() => setEditingSkill(emptySkill(cat.id))}
                  >
                    + Yetenek
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditingCat(cat)}>
                    Düzenle
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => deleteCategory(cat.id)}>
                    Sil
                  </Button>
                </div>
              </div>

              <div className="divide-y divide-rule">
                {catSkills.map((s, skillIdx) => {
                  const isSkillDragging = dragSkill?.id === s.id
                  const isSkillOver =
                    overSkillId === s.id &&
                    dragSkill?.categoryId === cat.id &&
                    dragSkill?.id !== s.id

                  return (
                    <div
                      key={s.id}
                      draggable
                      onDragStart={(e) => {
                        e.stopPropagation()
                        setDragSkill({ id: s.id, categoryId: cat.id })
                        e.dataTransfer.effectAllowed = 'move'
                      }}
                      onDragOver={(e) => {
                        if (!dragSkill || dragSkill.categoryId !== cat.id) return
                        e.preventDefault()
                        e.stopPropagation()
                        if (overSkillId !== s.id) setOverSkillId(s.id)
                      }}
                      onDragLeave={(e) => {
                        e.stopPropagation()
                        if (overSkillId === s.id) setOverSkillId(null)
                      }}
                      onDrop={(e) => {
                        if (!dragSkill || dragSkill.categoryId !== cat.id) return
                        e.preventDefault()
                        e.stopPropagation()
                        dropSkill(cat.id, catSkills, s.id)
                      }}
                      onDragEnd={(e) => {
                        e.stopPropagation()
                        setDragSkill(null)
                        setOverSkillId(null)
                      }}
                      className={`flex items-center justify-between gap-4 px-5 py-3 transition-colors ${
                        isSkillDragging
                          ? 'opacity-45 bg-elevated/60'
                          : isSkillOver
                            ? 'bg-accent-soft ring-1 ring-inset ring-orange-500/50'
                            : 'hover:bg-elevated/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          title="Yeteneği sürükle"
                          className="p-0.5 text-ink-muted hover:text-ink cursor-grab active:cursor-grabbing"
                        >
                          <GripVertical className="w-3.5 h-3.5" />
                        </span>
                        <div className="flex flex-col mr-1">
                          <button
                            type="button"
                            disabled={skillIdx === 0}
                            onClick={() => moveSkill(cat.id, catSkills, skillIdx, skillIdx - 1)}
                            aria-label="Yeteneği yukarı taşı"
                            className="p-0.5 text-ink-muted hover:text-accent disabled:opacity-25"
                          >
                            <ChevronUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={skillIdx === catSkills.length - 1}
                            onClick={() => moveSkill(cat.id, catSkills, skillIdx, skillIdx + 1)}
                            aria-label="Yeteneği aşağı taşı"
                            className="p-0.5 text-ink-muted hover:text-accent disabled:opacity-25"
                          >
                            <ChevronDown className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-sm font-medium text-ink">{s.name}</span>
                        {s.name_en && (
                          <span className="font-mono text-xs text-ink-muted">/ {s.name_en}</span>
                        )}
                        {s.featured && (
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-rule text-ink-muted">
                            Öne Çıkan
                          </span>
                        )}
                      </div>

                      <div className="flex gap-2 shrink-0">
                        <Button size="sm" variant="ghost" onClick={() => setEditingSkill(s)}>
                          Düzenle
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => deleteSkill(s.id)}>
                          Sil
                        </Button>
                      </div>
                    </div>
                  )
                })}
                {catSkills.length === 0 && (
                  <p className="font-mono text-xs text-ink-muted px-5 py-4">
                    Henüz yetenek yok.
                  </p>
                )}
              </div>
            </div>
          )
        })}
        {categories.length === 0 && (
          <p className="font-mono text-xs text-ink-muted py-10 text-center">
            Henüz kategori yok.
          </p>
        )}
      </div>
    </div>
  )
}
