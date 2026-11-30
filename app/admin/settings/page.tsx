'use client'
import { useEffect, useMemo, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import { Clock, Search, Upload, X } from 'lucide-react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import { createBrowserSupabase } from '@/lib/supabase-browser'
import { formatTimezoneLocation } from '@/lib/utils'

const FALLBACK_TIMEZONES = [
  'Europe/Istanbul',
  'Asia/Seoul',
  'Asia/Tokyo',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Amsterdam',
  'Europe/Paris',
  'Europe/Zurich',
  'Asia/Singapore',
  'Asia/Dubai',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'America/Toronto',
  'Australia/Sydney',
  'UTC',
]

const CITY_SUGGESTIONS_TR = [
  'Denizli, Türkiye',
  'İstanbul, Türkiye',
  'Ankara, Türkiye',
  'İzmir, Türkiye',
  'Seul, Güney Kore',
  'Busan, Güney Kore',
  'Tokyo, Japonya',
  'Berlin, Almanya',
  'Münih, Almanya',
  'Londra, Birleşik Krallık',
  'Amsterdam, Hollanda',
  'Zürih, İsviçre',
  'Paris, Fransa',
  'New York, ABD',
  'San Francisco, ABD',
  'Toronto, Kanada',
  'Singapur',
  'Dubai, BAE',
]

const CITY_SUGGESTIONS_EN = [
  'Denizli, Turkey',
  'Istanbul, Turkey',
  'Ankara, Turkey',
  'Izmir, Turkey',
  'Seoul, South Korea',
  'Busan, South Korea',
  'Tokyo, Japan',
  'Berlin, Germany',
  'Munich, Germany',
  'London, UK',
  'Amsterdam, Netherlands',
  'Zurich, Switzerland',
  'Paris, France',
  'New York, USA',
  'San Francisco, USA',
  'Toronto, Canada',
  'Singapore',
  'Dubai, UAE',
]

function getAllTimezones(): { value: string; label: string }[] {
  let raw: string[] = FALLBACK_TIMEZONES
  try {
    const supported = (Intl as any).supportedValuesOf?.('timeZone')
    if (Array.isArray(supported) && supported.length > 0) {
      raw = supported
    }
  } catch {
    // Fallback to curated list
  }

  const now = new Date()
  const list = raw.map((tz) => {
    let offset = ''
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        timeZoneName: 'shortOffset',
      }).formatToParts(now)
      offset = parts.find((p) => p.type === 'timeZoneName')?.value || ''
    } catch {
      offset = ''
    }
    return {
      value: tz,
      label: offset ? `${tz.replace(/_/g, ' ')} (${offset})` : tz.replace(/_/g, ' '),
    }
  })

  return [{ value: 'off', label: 'Saati Gizle (Kapalı)' }, ...list]
}

const fields = [
  { key: 'hero_name', label: 'Ad', placeholder: 'Emir' },
  { key: 'hero_surname', label: 'Soyad', placeholder: 'Cica' },
  { key: 'hero_title', label: 'Ünvan (TR)', placeholder: 'Siber Güvenlik & Web Geliştirici' },
  { key: 'hero_title_en', label: 'Ünvan (EN)', placeholder: 'Cybersecurity & Web Developer' },
  { key: 'hero_desc', label: 'Kısa Tanıtım (TR)', placeholder: 'Güvenli ve ölçeklenebilir...' },
  { key: 'hero_desc_en', label: 'Kısa Tanıtım (EN)', placeholder: 'Building secure and scalable...' },
  { key: 'about_text', label: 'Hakkımda Metni (TR)', placeholder: 'Ben...', textarea: true },
  { key: 'about_text_en', label: 'Hakkımda Metni (EN)', placeholder: 'I am...', textarea: true },
  { key: 'stat_projects', label: 'Proje İstatistiği', placeholder: '12+' },
  { key: 'stat_years', label: 'Deneyim Yılı', placeholder: '1' },
  { key: 'stat_clients', label: 'İş Birliği / Müşteri (boş/0 ise gizlenir)', placeholder: '' },
  { key: 'contact_desc', label: 'İletişim Açıklaması (TR)', placeholder: 'Yeni bir proje...', textarea: true },
  { key: 'contact_desc_en', label: 'İletişim Açıklaması (EN)', placeholder: 'Planning a project...', textarea: true },
  { key: 'contact_email', label: 'E-posta', placeholder: 'mail@example.com' },
  { key: 'contact_linkedin', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/...' },
  { key: 'contact_github', label: 'GitHub URL', placeholder: 'https://github.com/...' },
  { key: 'pgp_fingerprint', label: 'PGP Fingerprint (Opsiyonel)', placeholder: 'XXXX XXXX XXXX XXXX ...' },
  { key: 'pgp_key_url', label: 'PGP Public Key URL (Opsiyonel — security.txt içinde de görünür)', placeholder: 'https://keys.openpgp.org/...' },
]

export default function AdminSettings() {
  const [config, setConfig] = useState<Record<string, string>>({})
  const [tzQuery, setTzQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const allTimezones = useMemo(() => getAllTimezones(), [])

  const filteredTimezones = useMemo(() => {
    const q = tzQuery.trim().toLowerCase()
    if (!q) return allTimezones
    return allTimezones.filter(
      (tz) =>
        tz.value === 'off' ||
        tz.value.toLowerCase().includes(q) ||
        tz.label.toLowerCase().includes(q)
    )
  }, [allTimezones, tzQuery])

  const selectedTz = config.hero_timezone || 'Europe/Istanbul'
  const autoCityTr = formatTimezoneLocation(selectedTz, 'tr')
  const autoCityEn = formatTimezoneLocation(selectedTz, 'en')

  const previewTime = useMemo(() => {
    if (selectedTz === 'off') return ''
    try {
      return new Intl.DateTimeFormat('tr-TR', {
        timeZone: selectedTz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date())
    } catch {
      return ''
    }
  }, [selectedTz])

  useEffect(() => {
    fetch('/api/config')
      .then((r) => (r.ok ? r.json() : []))
      .then((data: any[]) => {
        if (!Array.isArray(data)) return
        setConfig(Object.fromEntries(data.map((d) => [d.key, d.value])))
      })
  }, [])

  const uploadPhoto = async (file: File) => {
    setUploading(true)
    try {
      const supabase = createBrowserSupabase()
      const ext = file.name.split('.').pop() || 'png'
      const fileName = `about/profile-${Date.now()}.${ext}`
      const { error } = await supabase.storage
        .from('images')
        .upload(fileName, file, { upsert: true })
      if (error) throw error
      const { data } = supabase.storage.from('images').getPublicUrl(fileName)
      setConfig((c) => ({ ...c, about_image: data.publicUrl }))
      toast.success('Fotoğraf yüklendi')
    } catch {
      toast.error('Fotoğraf yüklenemedi')
    }
    setUploading(false)
  }

  const save = async () => {
    setLoading(true)
    const payload = Object.entries(config).map(([key, value]) => ({ key, value }))
    const res = await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (res.ok) toast.success('Ayarlar kaydedildi')
    else toast.error('Hata oluştu')
    setLoading(false)
  }

  return (
    <div className="p-6 sm:p-8 max-w-2xl">
      <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">
        Configuration
      </p>
      <h1 className="font-display text-3xl font-bold text-ink mb-8">Site Ayarları</h1>

      <div className="rounded-xl border border-rule bg-card p-6 space-y-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted mb-2">
            Profil Fotoğrafı
          </p>
          {config.about_image && (
            <div className="relative w-28 h-28 mb-3 rounded-lg border border-rule overflow-hidden">
              <img
                src={config.about_image}
                alt="profil"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setConfig((c) => ({ ...c, about_image: '' }))}
                className="absolute top-1.5 right-1.5 rounded bg-black/75 p-1 text-white hover:bg-red-700"
                aria-label="Kaldır"
              >
                <X className="w-3 h-3" />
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
              if (f) uploadPhoto(f)
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="w-full rounded-md border border-dashed border-rule-strong hover:border-accent py-3.5 font-mono text-xs text-ink-secondary hover:text-accent transition-colors flex items-center justify-center gap-2"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Yükleniyor...' : 'Fotoğraf Seç'}
          </button>
        </div>

        {/* Location & Timezone block */}
        <div className="rounded-xl border border-rule bg-elevated/40 p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="hero-timezone"
              className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted"
            >
              Saat Dilimi ({allTimezones.length - 1} bölge)
            </label>
            {previewTime && (
              <span className="inline-flex items-center gap-1 font-mono text-xs text-accent tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                {config.hero_location?.trim() || autoCityTr} · {previewTime}
              </span>
            )}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={tzQuery}
              onChange={(e) => setTzQuery(e.target.value)}
              placeholder="Saat dilimi ara... (örn: Seoul, Istanbul, Berlin, Tokyo)"
              className="w-full rounded-md bg-card border border-rule text-ink pl-9 pr-3 py-2 text-xs outline-none focus:border-accent placeholder:text-ink-muted"
            />
          </div>

          <select
            id="hero-timezone"
            value={selectedTz}
            onChange={(e) => setConfig((c) => ({ ...c, hero_timezone: e.target.value }))}
            className="w-full rounded-md bg-card border border-rule-strong text-ink px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          >
            {filteredTimezones.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Şehir / Konum (TR)"
              list="city-suggestions-tr"
              placeholder={
                autoCityTr
                  ? `Boş bırakılırsa: ${autoCityTr}`
                  : 'Şehir yaz veya seç...'
              }
              value={config.hero_location || ''}
              onChange={(e) => setConfig((c) => ({ ...c, hero_location: e.target.value }))}
            />
            <Input
              label="City / Location (EN)"
              list="city-suggestions-en"
              placeholder={
                autoCityEn
                  ? `If empty: ${autoCityEn}`
                  : 'Type or select a city...'
              }
              value={config.hero_location_en || ''}
              onChange={(e) => setConfig((c) => ({ ...c, hero_location_en: e.target.value }))}
            />
          </div>

          <datalist id="city-suggestions-tr">
            {CITY_SUGGESTIONS_TR.map((city) => (
              <option key={city} value={city} />
            ))}
          </datalist>
          <datalist id="city-suggestions-en">
            {CITY_SUGGESTIONS_EN.map((city) => (
              <option key={city} value={city} />
            ))}
          </datalist>

          <p className="text-xs text-ink-muted">
            Şehir alanına istediğin yeri elle yazabilir veya listeden seçebilirsin. Boş
            bırakırsan seçtiğin saat diliminin şehri otomatik görünür.
          </p>
        </div>

        {fields.map((f) =>
          f.textarea ? (
            <Textarea
              key={f.key}
              label={f.label}
              placeholder={f.placeholder}
              value={config[f.key] || ''}
              onChange={(e) => setConfig((c) => ({ ...c, [f.key]: e.target.value }))}
            />
          ) : (
            <Input
              key={f.key}
              label={f.label}
              placeholder={f.placeholder}
              value={config[f.key] || ''}
              onChange={(e) => setConfig((c) => ({ ...c, [f.key]: e.target.value }))}
            />
          )
        )}

        <div className="pt-2">
          <Button onClick={save} disabled={loading || uploading}>
            {loading ? 'Kaydediliyor...' : 'Kaydet'}
          </Button>
        </div>
      </div>
    </div>
  )
}
