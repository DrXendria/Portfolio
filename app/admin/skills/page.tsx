'use client'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import {
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  GripVertical,
  Languages,
  Layers,
  Plus,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import AdminModal from '@/components/admin/AdminModal'
import type {
  CefrLevel,
  CertStatus,
  Skill,
  SkillCategory,
  SpokenLanguage,
  TimelineItem,
} from '@/lib/supabase'

const LEVEL_GROUPS: { group: string; options: { value: string; label: string }[] }[] = [
  {
    group: 'Genel',
    options: [{ value: 'Native', label: 'Ana Dil (Native)' }],
  },
  {
    group: 'CEFR (İngilizce, Almanca, vb.)',
    options: [
      { value: 'C2', label: 'C2 — Ustalık' },
      { value: 'C1', label: 'C1 — İleri' },
      { value: 'B2', label: 'B2 — Orta-Üstü' },
      { value: 'B1', label: 'B1 — Orta' },
      { value: 'A2', label: 'A2 — Temel-Üstü' },
      { value: 'A1', label: 'A1 — Başlangıç' },
    ],
  },
  {
    group: 'JLPT (Japonca)',
    options: [
      { value: 'JLPT N1', label: 'JLPT N1 — İleri' },
      { value: 'JLPT N2', label: 'JLPT N2 — Orta-Üstü' },
      { value: 'JLPT N3', label: 'JLPT N3 — Orta' },
      { value: 'JLPT N4', label: 'JLPT N4 — Temel' },
      { value: 'JLPT N5', label: 'JLPT N5 — Başlangıç' },
    ],
  },
  {
    group: 'TOPIK (Korece)',
    options: [
      { value: 'TOPIK 6', label: 'TOPIK 6 (TOPIK II · İleri)' },
      { value: 'TOPIK 5', label: 'TOPIK 5 (TOPIK II · İleri)' },
      { value: 'TOPIK 4', label: 'TOPIK 4 (TOPIK II · Orta-Üstü)' },
      { value: 'TOPIK 3', label: 'TOPIK 3 (TOPIK II · Orta)' },
      { value: 'TOPIK 2', label: 'TOPIK 2 (TOPIK I · Temel)' },
      { value: 'TOPIK 1', label: 'TOPIK 1 (TOPIK I · Başlangıç)' },
    ],
  },
  {
    group: 'HSK (Çince)',
    options: [
      { value: 'HSK 6', label: 'HSK 6' },
      { value: 'HSK 5', label: 'HSK 5' },
      { value: 'HSK 4', label: 'HSK 4' },
      { value: 'HSK 3', label: 'HSK 3' },
      { value: 'HSK 2', label: 'HSK 2' },
      { value: 'HSK 1', label: 'HSK 1' },
    ],
  },
]

const PRESET_LEVEL_VALUES = new Set(
  LEVEL_GROUPS.flatMap((g) => g.options.map((o) => o.value))
)

const STATUS_OPTIONS: { value: CertStatus; label: string }[] = [
  { value: '', label: 'Yok' },
  { value: 'earned', label: 'Sertifikalı (Alındı)' },
  { value: 'in_progress', label: 'Hazırlanıyor (Hedef)' },
]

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
  cert_name: '',
  cert_score: '',
  cert_url: '',
  cert_status: '',
  timeline_item_id: null,
})

const emptyLanguage = (): Partial<SpokenLanguage> => ({
  name: '',
  name_en: '',
  cefr: 'B1',
  cert_name: '',
  cert_score: '',
  cert_url: '',
  status: '',
  timeline_item_id: null,
  order_index: 0,
})

function reorderList<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list]
  const [moved] = copy.splice(from, 1)
  copy.splice(to, 0, moved)
  return copy
}

export default function AdminSkills() {
  const [tab, setTab] = useState<'tech' | 'languages'>('tech')

  const [categories, setCategories] = useState<SkillCategory[]>([])
  const [skills, setSkills] = useState<Skill[]>([])
  const [certificates, setCertificates] = useState<TimelineItem[]>([])
  const [languages, setLanguages] = useState<SpokenLanguage[]>([])
  const [missingLangTable, setMissingLangTable] = useState(false)

  const [editingCat, setEditingCat] = useState<Partial<SkillCategory> | null>(null)
  const [catSnap, setCatSnap] = useState('')
  const [editingSkill, setEditingSkill] = useState<Partial<Skill> | null>(null)
  const [skillSnap, setSkillSnap] = useState('')
  const [editingLang, setEditingLang] = useState<Partial<SpokenLanguage> | null>(null)
  const [langSnap, setLangSnap] = useState('')

  const openCat = (cat: Partial<SkillCategory>) => {
    setEditingCat(cat)
    setCatSnap(JSON.stringify(cat))
  }
  const openSkill = (skill: Partial<Skill>) => {
    setEditingSkill(skill)
    setSkillSnap(JSON.stringify(skill))
  }
  const openLang = (lang: Partial<SpokenLanguage>) => {
    setEditingLang(lang)
    setLangSnap(JSON.stringify(lang))
  }
  const [loading, setLoading] = useState(false)

  // Drag states
  const [dragCatId, setDragCatId] = useState<string | null>(null)
  const [overCatId, setOverCatId] = useState<string | null>(null)
  const [dragSkill, setDragSkill] = useState<{ id: string; categoryId: string } | null>(null)
  const [overSkillId, setOverSkillId] = useState<string | null>(null)
  const [dragLangId, setDragLangId] = useState<string | null>(null)
  const [overLangId, setOverLangId] = useState<string | null>(null)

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

  const loadCertificates = async () => {
    const r = await fetch('/api/timeline')
    const d = r.ok ? await r.json() : { items: [] }
    const list: TimelineItem[] = Array.isArray(d?.items) ? d.items : []
    setCertificates(list.filter((i) => i.type === 'certificate' || i.type === 'award'))
  }

  const loadLanguages = async () => {
    const r = await fetch('/api/languages')
    const d = r.ok ? await r.json() : { items: [] }
    setMissingLangTable(Boolean(d?.missingTable))
    const list: SpokenLanguage[] = Array.isArray(d?.items) ? d.items : []
    setLanguages([...list].sort((a, b) => a.order_index - b.order_index))
  }

  useEffect(() => {
    loadCategories()
    loadSkills()
    loadCertificates()
    loadLanguages()
  }, [])

  // --- Category reordering ---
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
    persistCategoryOrder(reorderList(categories, from, to), categories)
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

  // --- Skill reordering ---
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

  // --- Language reordering ---
  const persistLanguagesOrder = async (
    nextList: SpokenLanguage[],
    prevList: SpokenLanguage[]
  ) => {
    const indexed = nextList.map((l, idx) => ({ ...l, order_index: idx }))
    setLanguages(indexed)
    const res = await fetch('/api/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        table: 'languages',
        items: indexed.map((l) => ({ id: l.id, order_index: l.order_index })),
      }),
    })
    if (res.ok) toast.success('Dil sırası kaydedildi')
    else {
      setLanguages(prevList)
      toast.error('Sıralama kaydedilemedi')
    }
  }

  const moveLanguage = (from: number, to: number) => {
    if (to < 0 || to >= languages.length || from === to) return
    persistLanguagesOrder(reorderList(languages, from, to), languages)
  }

  const dropLanguage = (targetId: string) => {
    if (!dragLangId || dragLangId === targetId) {
      setDragLangId(null)
      setOverLangId(null)
      return
    }
    const from = languages.findIndex((l) => l.id === dragLangId)
    const to = languages.findIndex((l) => l.id === targetId)
    setDragLangId(null)
    setOverLangId(null)
    if (from === -1 || to === -1) return
    moveLanguage(from, to)
  }

  // --- CRUD handlers ---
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

  const saveLanguage = async () => {
    if (!editingLang?.name?.trim()) {
      toast.error('Dil adı zorunlu')
      return
    }
    setLoading(true)
    const isNew = !editingLang.id
    const url = isNew ? '/api/languages' : `/api/languages/${editingLang.id}`
    const payload = {
      ...editingLang,
      order_index: isNew ? languages.length : editingLang.order_index ?? 0,
    }
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (res.ok) {
      toast.success(isNew ? 'Dil eklendi' : 'Güncellendi')
      setEditingLang(null)
      await loadLanguages()
    } else {
      const err = await res.json().catch(() => ({}))
      toast.error(err.error || 'Hata oluştu')
    }
    setLoading(false)
  }

  const deleteLanguage = async (id: string) => {
    if (!confirm('Bu dil kaydını silmek istediğinden emin misin?')) return
    const res = await fetch(`/api/languages/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Silindi')
      loadLanguages()
    } else {
      toast.error('Silinemedi')
    }
  }

  return (
    <div className="p-6 sm:p-8 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">
            Capabilities
          </p>
          <h1 className="font-display text-3xl font-bold text-ink">
            Yetenekler &amp; Diller
          </h1>
        </div>

        {tab === 'tech' ? (
          <Button onClick={() => openCat(emptyCategory())}>
            <Plus className="w-4 h-4" /> Yeni Kategori
          </Button>
        ) : (
          <Button onClick={() => openLang(emptyLanguage())} disabled={missingLangTable}>
            <Plus className="w-4 h-4" /> Yeni Dil
          </Button>
        )}
      </div>

      {/* Tab switcher */}
      <div className="flex flex-wrap items-center gap-2 mt-4 mb-6">
        <button
          type="button"
          onClick={() => setTab('tech')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors ${
            tab === 'tech'
              ? 'bg-orange-600 text-white border-orange-600'
              : 'bg-card text-ink-secondary border-rule hover:border-rule-strong'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Teknik Yetenekler ({skills.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('languages')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border transition-colors ${
            tab === 'languages'
              ? 'bg-orange-600 text-white border-orange-600'
              : 'bg-card text-ink-secondary border-rule hover:border-rule-strong'
          }`}
        >
          <Languages className="w-3.5 h-3.5" />
          Konuşulan Diller ({languages.length})
        </button>
      </div>

      {tab === 'tech' ? (
        <>
          <p className="text-xs text-ink-muted mb-6">
            Kategorileri ve yetenekleri sürükleyip sıralayabilir, yeteneklere sertifika veya hedef
            sınav bilgisi bağlayabilirsin.
          </p>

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
                        onClick={() => openSkill(emptySkill(cat.id))}
                      >
                        + Yetenek
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => openCat(cat)}>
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
                      const linkedCert = s.timeline_item_id
                        ? certificates.find((c) => c.id === s.timeline_item_id)
                        : null
                      const certLabel = s.cert_name || linkedCert?.title || ''
                      const hasCertInfo = Boolean(certLabel || s.cert_score || s.cert_status)
                      const isInProgress = s.cert_status === 'in_progress'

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
                            {hasCertInfo && (
                              <span
                                className={`inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded border ${
                                  isInProgress
                                    ? 'border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-300'
                                    : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                                }`}
                              >
                                {isInProgress ? (
                                  <Clock className="w-3 h-3" />
                                ) : (
                                  <BadgeCheck className="w-3 h-3" />
                                )}
                                {[certLabel || (isInProgress ? 'Hazırlanıyor' : 'Sertifikalı'), s.cert_score]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </span>
                            )}
                            {s.featured && (
                              <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-rule text-ink-muted">
                                Öne Çıkan
                              </span>
                            )}
                          </div>

                          <div className="flex gap-2 shrink-0">
                            <Button size="sm" variant="ghost" onClick={() => openSkill(s)}>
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
        </>
      ) : (
        <>
          <p className="text-xs text-ink-muted mb-6">
            Konuştuğun yabancı dilleri, seviyeni (CEFR, JLPT, TOPIK, HSK veya özel) ve varsa dil
            sınavı sertifika / puanını ekleyip sıralayabilirsin.
          </p>

          {missingLangTable && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-5 mb-6 text-sm text-amber-700 dark:text-amber-300">
              `languages` tablosu henüz Supabase veritabanında oluşturulmamış. Verdiğim SQL
              kodunu Supabase SQL Editor&apos;da çalıştırdığında burası aktif olur.
            </div>
          )}

          <div className="space-y-2.5">
            {languages.map((lang, idx) => {
              const isDragging = dragLangId === lang.id
              const isOver = overLangId === lang.id && dragLangId !== lang.id
              const linkedCert = lang.timeline_item_id
                ? certificates.find((c) => c.id === lang.timeline_item_id)
                : null
              const certLabel = lang.cert_name || linkedCert?.title || ''

              return (
                <div
                  key={lang.id}
                  draggable
                  onDragStart={(e) => {
                    setDragLangId(lang.id)
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                  onDragOver={(e) => {
                    e.preventDefault()
                    if (overLangId !== lang.id) setOverLangId(lang.id)
                  }}
                  onDragLeave={() => {
                    if (overLangId === lang.id) setOverLangId(null)
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    dropLanguage(lang.id)
                  }}
                  onDragEnd={() => {
                    setDragLangId(null)
                    setOverLangId(null)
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
                          onClick={() => moveLanguage(idx, idx - 1)}
                          aria-label="Yukarı taşı"
                          className="p-0.5 text-ink-muted hover:text-accent disabled:opacity-25"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === languages.length - 1}
                          onClick={() => moveLanguage(idx, idx + 1)}
                          aria-label="Aşağı taşı"
                          className="p-0.5 text-ink-muted hover:text-accent disabled:opacity-25"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded border border-accent/40 bg-accent-soft text-accent">
                          {lang.cefr}
                        </span>
                        <p className="font-display font-semibold text-base text-ink truncate">
                          {lang.name}
                        </p>
                        {lang.name_en && (
                          <span className="font-mono text-xs text-ink-muted">
                            / {lang.name_en}
                          </span>
                        )}
                      </div>
                      {(certLabel || lang.cert_score || lang.status) && (
                        <p className="font-mono text-xs text-ink-muted mt-0.5 truncate">
                          {[
                            lang.status === 'in_progress'
                              ? 'Hazırlanıyor'
                              : lang.status === 'earned'
                                ? 'Sertifikalı'
                                : '',
                            certLabel,
                            lang.cert_score ? `Puan: ${lang.cert_score}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 shrink-0 pl-8 sm:pl-0">
                    <Button size="sm" variant="ghost" onClick={() => openLang(lang)}>
                      Düzenle
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => deleteLanguage(lang.id)}>
                      Sil
                    </Button>
                  </div>
                </div>
              )
            })}
            {!missingLangTable && languages.length === 0 && (
              <p className="font-mono text-xs text-ink-muted py-10 text-center">
                Henüz yabancı dil eklenmedi.
              </p>
            )}
          </div>
        </>
      )}

      {/* Category Modal */}
      <AdminModal
        open={editingCat !== null}
        onClose={() => setEditingCat(null)}
        dirty={editingCat !== null && JSON.stringify(editingCat) !== catSnap}
        title={editingCat?.id ? 'Kategori Düzenle' : 'Yeni Kategori'}
        subtitle="Skill Category"
        size="md"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditingCat(null)}>
              İptal
            </Button>
            <Button onClick={saveCategory} disabled={loading} size="sm">
              {loading ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </>
        }
      >
        {editingCat && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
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
            <div className="grid sm:grid-cols-2 gap-4">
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
          </div>
        )}
      </AdminModal>

      {/* Skill Modal */}
      <AdminModal
        open={editingSkill !== null}
        onClose={() => setEditingSkill(null)}
        dirty={editingSkill !== null && JSON.stringify(editingSkill) !== skillSnap}
        title={editingSkill?.id ? 'Yetenek Düzenle' : 'Yeni Yetenek'}
        subtitle="Technical Skill"
        size="lg"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditingSkill(null)}>
              İptal
            </Button>
            <Button onClick={saveSkill} disabled={loading} size="sm">
              {loading ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </>
        }
      >
        {editingSkill && (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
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

            <div className="grid sm:grid-cols-3 gap-4">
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

            <div className="rounded-lg border border-rule bg-elevated/45 p-4 space-y-4">
              <p className="font-mono text-xs uppercase tracking-wider text-ink-secondary">
                Sertifika / Sınav Bilgisi (Opsiyonel)
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                    Timeline Sertifikasına Bağla (Opsiyonel)
                  </label>
                  <select
                    className="w-full rounded-md bg-card border border-rule-strong text-ink px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                    value={editingSkill.timeline_item_id || ''}
                    onChange={(e) => {
                      const tid = e.target.value || null
                      setEditingSkill((p) => ({
                        ...p!,
                        timeline_item_id: tid,
                        cert_status:
                          tid && !p?.cert_status ? 'earned' : p?.cert_status || '',
                      }))
                    }}
                  >
                    <option value="">Bağlı değil</option>
                    {certificates.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                        {c.organization ? ` (${c.organization})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                    Durum
                  </label>
                  <select
                    className="w-full rounded-md bg-card border border-rule-strong text-ink px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                    value={editingSkill.cert_status || ''}
                    onChange={(e) =>
                      setEditingSkill((p) => ({
                        ...p!,
                        cert_status: e.target.value as CertStatus,
                      }))
                    }
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <Input
                  label="Sertifika / Sınav Adı"
                  value={editingSkill.cert_name || ''}
                  onChange={(e) =>
                    setEditingSkill((p) => ({ ...p!, cert_name: e.target.value }))
                  }
                />
                <Input
                  label="Sınav Puanı / Not"
                  value={editingSkill.cert_score || ''}
                  onChange={(e) =>
                    setEditingSkill((p) => ({ ...p!, cert_score: e.target.value }))
                  }
                />
                <Input
                  label="Sertifika / Doğrulama URL"
                  value={editingSkill.cert_url || ''}
                  onChange={(e) =>
                    setEditingSkill((p) => ({ ...p!, cert_url: e.target.value }))
                  }
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-ink-secondary cursor-pointer">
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
          </div>
        )}
      </AdminModal>

      {/* Spoken Language Modal */}
      <AdminModal
        open={editingLang !== null}
        onClose={() => setEditingLang(null)}
        dirty={editingLang !== null && JSON.stringify(editingLang) !== langSnap}
        title={editingLang?.id ? 'Dili Düzenle' : 'Yeni Dil Ekle'}
        subtitle="Spoken Language"
        size="lg"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditingLang(null)}>
              İptal
            </Button>
            <Button onClick={saveLanguage} disabled={loading} size="sm">
              {loading ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </>
        }
      >
        {editingLang && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Dil Adı (TR)"
                value={editingLang.name || ''}
                onChange={(e) => setEditingLang((p) => ({ ...p!, name: e.target.value }))}
              />
              <Input
                label="Dil Adı (EN)"
                value={editingLang.name_en || ''}
                onChange={(e) => setEditingLang((p) => ({ ...p!, name_en: e.target.value }))}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  Seviye (CEFR / JLPT / TOPIK)
                </label>
                <select
                  className="w-full rounded-md bg-card border border-rule-strong text-ink px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                  value={
                    PRESET_LEVEL_VALUES.has(editingLang.cefr || 'B1')
                      ? editingLang.cefr || 'B1'
                      : '__custom__'
                  }
                  onChange={(e) => {
                    const v = e.target.value
                    setEditingLang((p) => ({
                      ...p!,
                      cefr: (v === '__custom__' ? '' : v) as CefrLevel,
                    }))
                  }}
                >
                  {LEVEL_GROUPS.map((grp) => (
                    <optgroup key={grp.group} label={grp.group}>
                      {grp.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                  <option value="__custom__">Özel Seviye...</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  Sertifika Durumu
                </label>
                <select
                  className="w-full rounded-md bg-card border border-rule-strong text-ink px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                  value={editingLang.status || ''}
                  onChange={(e) =>
                    setEditingLang((p) => ({ ...p!, status: e.target.value as CertStatus }))
                  }
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {!PRESET_LEVEL_VALUES.has(editingLang.cefr || '') && (
              <Input
                label="Özel Seviye"
                value={editingLang.cefr || ''}
                onChange={(e) => setEditingLang((p) => ({ ...p!, cefr: e.target.value }))}
              />
            )}

            <div className="rounded-lg border border-rule bg-elevated/45 p-4 space-y-4">
              <p className="font-mono text-xs uppercase tracking-wider text-ink-secondary">
                Sertifika / Sınav Bilgisi (Opsiyonel)
              </p>

              <div className="flex flex-col gap-1.5">
                <label className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  Timeline Sertifikasına Bağla (Opsiyonel)
                </label>
                <select
                  className="w-full rounded-md bg-card border border-rule-strong text-ink px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                  value={editingLang.timeline_item_id || ''}
                  onChange={(e) => {
                    const tid = e.target.value || null
                    setEditingLang((p) => ({
                      ...p!,
                      timeline_item_id: tid,
                      status: tid && !p?.status ? 'earned' : p?.status || '',
                    }))
                  }}
                >
                  <option value="">Bağlı değil</option>
                  {certificates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                      {c.organization ? ` (${c.organization})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <Input
                  label="Sertifika / Sınav Adı"
                  value={editingLang.cert_name || ''}
                  onChange={(e) =>
                    setEditingLang((p) => ({ ...p!, cert_name: e.target.value }))
                  }
                />
                <Input
                  label="Sınav Puanı / Not"
                  value={editingLang.cert_score || ''}
                  onChange={(e) =>
                    setEditingLang((p) => ({ ...p!, cert_score: e.target.value }))
                  }
                />
                <Input
                  label="Sertifika / Doğrulama URL"
                  value={editingLang.cert_url || ''}
                  onChange={(e) =>
                    setEditingLang((p) => ({ ...p!, cert_url: e.target.value }))
                  }
                />
              </div>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  )
}
