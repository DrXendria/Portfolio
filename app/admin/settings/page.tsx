'use client'
import { useEffect, useMemo, useState, useRef } from 'react'
import toast from 'react-hot-toast'
import { Check, Clock, Copy, Search, ShieldCheck, Trash2, Upload, X } from 'lucide-react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import { uploadMediaFile } from '@/lib/upload-client'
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
  { key: 'hero_name', label: 'Ad' },
  { key: 'hero_surname', label: 'Soyad' },
  { key: 'hero_title', label: 'Ünvan (TR)' },
  { key: 'hero_title_en', label: 'Ünvan (EN)' },
  { key: 'hero_desc', label: 'Kısa Tanıtım (TR)' },
  { key: 'hero_desc_en', label: 'Kısa Tanıtım (EN)' },
  { key: 'about_text', label: 'Hakkımda Metni (TR)', textarea: true },
  { key: 'about_text_en', label: 'Hakkımda Metni (EN)', textarea: true },
  { key: 'stat_projects', label: 'Proje İstatistiği' },
  { key: 'stat_years', label: 'Deneyim Yılı' },
  { key: 'stat_clients', label: 'İş Birliği / Müşteri (boş/0 ise gizlenir)' },
  { key: 'contact_desc', label: 'İletişim Açıklaması (TR)', textarea: true },
  { key: 'contact_desc_en', label: 'İletişim Açıklaması (EN)', textarea: true },
  { key: 'contact_email', label: 'E-posta' },
  { key: 'contact_linkedin', label: 'LinkedIn URL' },
  { key: 'contact_github', label: 'GitHub URL' },
  { key: 'pgp_fingerprint', label: 'PGP Fingerprint (Opsiyonel)' },
  { key: 'pgp_key_url', label: 'PGP Public Key URL (Opsiyonel)' },
]

export default function AdminSettings() {
  const [config, setConfig] = useState<Record<string, string>>({})
  const [initialSnap, setInitialSnap] = useState('')
  const [tzQuery, setTzQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // 2FA (TOTP) state
  const [mfaLoaded, setMfaLoaded] = useState(false)
  const [mfaEnabled, setMfaEnabled] = useState(false)
  const [mfaFactors, setMfaFactors] = useState<
    { id: string; friendlyName: string; createdAt?: string }[]
  >([])
  const [mfaEnroll, setMfaEnroll] = useState<{
    factorId: string
    qrCode: string
    secret: string
  } | null>(null)
  const [mfaCode, setMfaCode] = useState('')
  const [mfaBusy, setMfaBusy] = useState(false)
  const [secretCopied, setSecretCopied] = useState(false)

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

  const loadMfaStatus = () =>
    fetch('/api/auth/mfa')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setMfaEnabled(Boolean(d.enabled))
          setMfaFactors(Array.isArray(d.factors) ? d.factors : [])
        }
        setMfaLoaded(true)
      })
      .catch(() => setMfaLoaded(true))

  useEffect(() => {
    fetch('/api/config')
      .then((r) => (r.ok ? r.json() : []))
      .then((data: any[]) => {
        if (!Array.isArray(data)) return
        const loaded = Object.fromEntries(data.map((d) => [d.key, d.value]))
        setConfig(loaded)
        setInitialSnap(JSON.stringify(loaded))
      })
    loadMfaStatus()
  }, [])

  const isDirty = initialSnap !== '' && JSON.stringify(config) !== initialSnap

  useEffect(() => {
    if (!isDirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty])

  const startMfaSetup = async () => {
    setMfaBusy(true)
    const res = await fetch('/api/auth/mfa', { method: 'POST' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data?.factorId) {
      toast.error(data.error || '2FA kurulumu başlatılamadı')
      setMfaBusy(false)
      return
    }
    setMfaEnroll({
      factorId: data.factorId,
      qrCode: data.qrCode,
      secret: data.secret,
    })
    setMfaCode('')
    setMfaBusy(false)
  }

  const verifyMfaSetup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mfaEnroll) return
    const cleaned = mfaCode.replace(/\s+/g, '')
    if (!/^\d{6}$/.test(cleaned)) {
      toast.error('6 haneli doğrulama kodunu gir')
      return
    }
    setMfaBusy(true)
    const res = await fetch('/api/auth/mfa', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ factorId: mfaEnroll.factorId, code: cleaned }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      toast.error(data.error || 'Kod doğrulanamadı')
      setMfaBusy(false)
      return
    }
    toast.success('2FA etkinleştirildi')
    setMfaEnroll(null)
    setMfaCode('')
    await loadMfaStatus()
    setMfaBusy(false)
  }

  const disableMfa = async (factorId: string) => {
    if (!confirm("İki adımlı doğrulamayı (2FA) kaldırmak istediğinden emin misin?")) return
    setMfaBusy(true)
    const res = await fetch('/api/auth/mfa', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ factorId }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      toast.error(data.error || '2FA kaldırılamadı')
      setMfaBusy(false)
      return
    }
    toast.success('2FA devre dışı bırakıldı')
    await loadMfaStatus()
    setMfaBusy(false)
  }

  const copySecret = () => {
    if (!mfaEnroll?.secret) return
    navigator.clipboard.writeText(mfaEnroll.secret)
    setSecretCopied(true)
    toast.success('Gizli anahtar kopyalandı')
    setTimeout(() => setSecretCopied(false), 1800)
  }

  const uploadPhoto = async (file: File) => {
    setUploading(true)
    try {
      const publicUrl = await uploadMediaFile(file, 'about')
      setConfig((c) => ({ ...c, about_image: publicUrl }))
      toast.success('Fotoğraf yüklendi')
    } catch (err: any) {
      toast.error(err?.message || 'Fotoğraf yüklenemedi')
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
    if (res.ok) {
      toast.success('Ayarlar kaydedildi')
      setInitialSnap(JSON.stringify(config))
    } else toast.error('Hata oluştu')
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
              value={config[f.key] || ''}
              onChange={(e) => setConfig((c) => ({ ...c, [f.key]: e.target.value }))}
            />
          ) : (
            <Input
              key={f.key}
              label={f.label}
              value={config[f.key] || ''}
              onChange={(e) => setConfig((c) => ({ ...c, [f.key]: e.target.value }))}
            />
          )
        )}

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <Button onClick={save} disabled={loading || uploading}>
            {loading ? 'Kaydediliyor...' : 'Kaydet'}
          </Button>
          {isDirty && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-amber-600 dark:text-amber-300">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              Kaydedilmemiş değişiklikler var
            </span>
          )}
        </div>
      </div>

      {/* Two-Factor Authentication (TOTP MFA) */}
      <div className="rounded-xl border border-rule bg-card p-6 mt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                İki Adımlı Doğrulama (2FA / Authenticator)
              </h2>
              <p className="text-xs text-ink-muted">
                Admin girişinde şifreye ek olarak 6 haneli tek kullanımlık kod ister.
              </p>
            </div>
          </div>

          {mfaLoaded && (
            <span
              className={`font-mono text-[11px] px-2.5 py-1 rounded-full border ${
                mfaEnabled
                  ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                  : 'border-rule bg-elevated text-ink-muted'
              }`}
            >
              {mfaEnabled ? 'Aktif' : 'Kapalı'}
            </span>
          )}
        </div>

        {!mfaLoaded ? (
          <p className="font-mono text-xs text-ink-muted">Durum kontrol ediliyor...</p>
        ) : mfaEnabled ? (
          <div className="space-y-3">
            {mfaFactors.map((factor) => (
              <div
                key={factor.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rule bg-elevated/45 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{factor.friendlyName}</p>
                  {factor.createdAt && (
                    <p className="font-mono text-[11px] text-ink-muted">
                      Kurulum: {new Date(factor.createdAt).toLocaleDateString('tr-TR')}
                    </p>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={mfaBusy}
                  onClick={() => disableMfa(factor.id)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  2FA Kaldır
                </Button>
              </div>
            ))}
          </div>
        ) : mfaEnroll ? (
          <div className="rounded-xl border border-rule bg-elevated/45 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              <img
                src={mfaEnroll.qrCode}
                alt="2FA QR Code"
                className="w-40 h-40 rounded-lg bg-white p-2 border border-rule shrink-0"
              />
              <div className="space-y-3 flex-1 min-w-0">
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Google Authenticator, 1Password veya Authy uygulamanla soldaki QR kodu okut ya da
                  aşağıdaki anahtarı elle gir:
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 font-mono text-xs px-3 py-2 rounded-md bg-card border border-rule text-ink break-all">
                    {mfaEnroll.secret}
                  </code>
                  <button
                    type="button"
                    onClick={copySecret}
                    aria-label="Anahtarı kopyala"
                    className="p-2 rounded-md border border-rule bg-card text-ink-secondary hover:text-ink"
                  >
                    {secretCopied ? (
                      <Check className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <form onSubmit={verifyMfaSetup} className="flex flex-wrap items-end gap-3 pt-2 border-t border-rule">
              <div className="w-48">
                <Input
                  label="Uygulamadaki 6 Haneli Kod"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="font-mono tracking-[0.25em] text-center"
                />
              </div>
              <Button type="submit" size="sm" disabled={mfaBusy || mfaCode.length !== 6}>
                Doğrula ve Etkinleştir
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setMfaEnroll(null)
                  setMfaCode('')
                }}
              >
                İptal
              </Button>
            </form>
          </div>
        ) : (
          <div>
            <Button onClick={startMfaSetup} disabled={mfaBusy} variant="ghost" size="sm">
              <ShieldCheck className="w-4 h-4 text-accent" />
              {mfaBusy ? 'Hazırlanıyor...' : '2FA Kur'}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
