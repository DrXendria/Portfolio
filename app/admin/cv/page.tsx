'use client'
import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { ExternalLink, Upload } from 'lucide-react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { createBrowserSupabase } from '@/lib/supabase-browser'

export default function AdminCV() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch('/api/config')
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: any[]) => {
        if (!Array.isArray(rows)) return
        const found = rows.find((item) => item.key === 'cv_url')
        if (found?.value) setUrl(found.value)
      })
  }, [])

  const uploadPdf = async (file: File) => {
    setUploading(true)
    try {
      const supabase = createBrowserSupabase()
      const fileName = `cv/resume-${Date.now()}.pdf`
      const { error } = await supabase.storage
        .from('images')
        .upload(fileName, file, { upsert: true, contentType: 'application/pdf' })
      if (error) throw error
      const { data } = supabase.storage.from('images').getPublicUrl(fileName)
      setUrl(data.publicUrl)
      toast.success('CV yüklendi — kaydetmeyi unutma')
    } catch {
      toast.error('PDF yüklenemedi (URL ile manuel ekleyebilirsin)')
    }
    setUploading(false)
  }

  const save = async () => {
    setLoading(true)
    const res = await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ key: 'cv_url', value: url.trim() }]),
    })
    if (res.ok) toast.success('CV URL kaydedildi')
    else toast.error('Kaydedilirken hata oluştu')
    setLoading(false)
  }

  return (
    <div className="p-6 sm:p-8 max-w-xl">
      <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">Resume</p>
      <h1 className="font-serif text-3xl text-ink mb-2">CV Yönetimi</h1>
      <p className="text-sm text-ink-secondary mb-8 leading-relaxed">
        PDF dosyanı doğrudan yükleyebilir veya harici bir public bağlantı girebilirsin.
      </p>

      <div className="rounded-lg border border-rule bg-card p-6 space-y-5">
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) uploadPdf(f)
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="w-full rounded-md border border-dashed border-rule-strong hover:border-accent py-4 text-xs font-mono text-ink-secondary hover:text-accent transition-colors flex items-center justify-center gap-2"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'YÜKLENİYOR...' : 'PDF DOSYASI YÜKLE'}
          </button>
        </div>

        <Input
          label="CV Dosya URL"
          placeholder="https://..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />

        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-accent hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Mevcut CV bağlantısını aç
          </a>
        )}

        <div>
          <Button onClick={save} disabled={loading || uploading}>
            {loading ? 'Kaydediliyor...' : 'Kaydet'}
          </Button>
        </div>
      </div>
    </div>
  )
}
