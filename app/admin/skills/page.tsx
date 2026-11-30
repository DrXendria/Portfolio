'use client'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Plus } from 'lucide-react'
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

export default function AdminSkills() {
  const [categories, setCategories] = useState<SkillCategory[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [editingCat, setEditingCat] = useState<Partial<SkillCategory> | null>(null)
  const [editingSkill, setEditingSkill] = useState<Partial<Skill> | null>(null)
  const [loading, setLoading] = useState(false)

  const loadCategories = async () => {
    const r = await fetch('/api/skill-categories')
    const data = r.ok ? await r.json() : []
    setCategories(Array.isArray(data) ? data : [])
  }
  const loadSkills = async () => {
    const r = await fetch('/api/skills')
    const data = r.ok ? await r.json() : []
    setSkills(Array.isArray(data) ? data : [])
  }

  useEffect(() => {
    loadCategories()
    loadSkills()
  }, [])

  const saveCategory = async () => {
    if (!editingCat?.name?.trim()) {
      toast.error('Kategori adı zorunlu')
      return
    }
    setLoading(true)
    const isNew = !editingCat.id
    const url = isNew ? '/api/skill-categories' : `/api/skill-categories/${editingCat.id}`
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingCat),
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
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingSkill),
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

  const sortedCategories = [...categories].sort((a, b) => a.order_index - b.order_index)

  return (
    <div className="p-6 sm:p-8 max-w-5xl">
      <div className="flex items-center justify-between gap-4 mb-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">
            Capabilities
          </p>
          <h1 className="font-serif text-3xl text-ink">Yetenekler</h1>
        </div>
        <Button onClick={() => setEditingCat(emptyCategory())}>
          <Plus className="w-4 h-4" /> Yeni Kategori
        </Button>
      </div>

      {editingCat !== null && (
        <div className="rounded-lg border border-rule-strong bg-card p-6 mb-8">
          <h2 className="font-serif text-xl text-ink mb-4">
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
        <div className="rounded-lg border border-rule-strong bg-card p-6 mb-8">
          <h2 className="font-serif text-xl text-ink mb-4">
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
              label="Seviye (85+: Ana Odak)"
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

      <div className="space-y-6">
        {sortedCategories.map((cat) => {
          const catSkills = skills
            .filter((s) => s.category_id === cat.id)
            .sort((a, b) => a.order_index - b.order_index)

          return (
            <div key={cat.id} className="rounded-lg border border-rule bg-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-rule">
                <div className="flex items-center gap-2.5">
                  <span className="font-serif text-lg text-ink">{cat.name}</span>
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
                {catSkills.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-elevated/40"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`text-sm ${
                          s.level >= 85
                            ? 'font-medium text-ink underline decoration-accent/50 underline-offset-4'
                            : 'text-ink-secondary'
                        }`}
                      >
                        {s.name}
                      </span>
                      {s.name_en && (
                        <span className="font-mono text-xs text-ink-muted">/ {s.name_en}</span>
                      )}
                      <span className="font-mono text-xs text-ink-muted">{s.level}</span>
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
                ))}
                {catSkills.length === 0 && (
                  <p className="font-mono text-xs text-ink-muted px-5 py-4">
                    Henüz yetenek yok.
                  </p>
                )}
              </div>
            </div>
          )
        })}
        {sortedCategories.length === 0 && (
          <p className="font-mono text-xs text-ink-muted py-10 text-center">
            Henüz kategori yok.
          </p>
        )}
      </div>
    </div>
  )
}
