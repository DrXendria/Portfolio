'use client'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { ArrowUpRight, Check, Copy, Github, KeyRound, Linkedin, Mail, Send, Shield } from 'lucide-react'
import SectionHeader from '@/components/ui/SectionHeader'
import Input from '@/components/ui/Input'
import Textarea from '@/components/ui/Textarea'
import Button from '@/components/ui/Button'
import { useLocale } from '@/app/providers'
import type { SiteConfig } from '@/lib/supabase'

type Props = { config: SiteConfig }

export default function ContactSection({ config }: Props) {
  const [form, setForm] = useState({ name: '', email: '', message: '', website: '' })
  const [loading, setLoading] = useState(false)
  const [copiedKey, setCopiedKey] = useState<'email' | 'pgp' | null>(null)
  const { locale } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const contactDesc =
    locale === 'en'
      ? config.contact_desc_en ||
        config.contact_desc ||
        'Have a project, idea, or question? Feel free to send a message.'
      : config.contact_desc ||
        'Bir proje, fikir ya da soru için bana her zaman yazabilirsin.'

  const copyValue = async (text: string, which: 'email' | 'pgp') => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(which)
      toast.success(
        which === 'email'
          ? t('E-posta kopyalandı', 'Email copied')
          : t('PGP parmak izi kopyalandı', 'PGP fingerprint copied')
      )
      setTimeout(() => setCopiedKey(null), 2000)
    } catch {
      toast.error(t('Kopyalanamadı', 'Could not copy'))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error(t('Tüm alanları doldurun', 'Please fill in all fields'))
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (res.status === 429) {
          toast.error(t('Çok fazla deneme, biraz sonra tekrar dene', 'Too many requests, try again later'))
        } else {
          toast.error(data.error || t('Bir hata oluştu', 'An error occurred'))
        }
        return
      }
      toast.success(t('Mesajın iletildi!', 'Message sent!'))
      setForm({ name: '', email: '', message: '', website: '' })
    } catch {
      toast.error(t('Bir hata oluştu, tekrar dene', 'An error occurred, please try again'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="max-w-5xl mx-auto px-6 py-20 border-t border-rule">
      <SectionHeader
        index={t('İletişim', 'Contact')}
        title={t('Bana Ulaş', 'Get in Touch')}
        tone="rose"
      />

      <div className="grid md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-5 card-elevated card-neon rounded-2xl p-6 sm:p-7 space-y-6">
          <p className="text-sm sm:text-[15px] text-ink-secondary leading-relaxed">
            {contactDesc}
          </p>

          <div className="space-y-2.5">
            {config.contact_email && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-orange-500/10 border border-orange-500/30 shadow-[0_0_16px_-6px_var(--neon-orange)] px-4 py-3">
                <a
                  href={`mailto:${config.contact_email}`}
                  className="flex items-center gap-2.5 text-sm font-medium text-ink hover:text-accent transition-colors min-w-0"
                >
                  <Mail className="w-4 h-4 text-orange-500 shrink-0" />
                  <span className="truncate font-mono text-xs">{config.contact_email}</span>
                </a>
                <button
                  type="button"
                  onClick={() => copyValue(config.contact_email, 'email')}
                  aria-label={t('E-postayı kopyala', 'Copy email')}
                  className="p-1.5 rounded-lg text-ink-secondary hover:text-accent hover:bg-card transition-colors shrink-0"
                >
                  {copiedKey === 'email' ? (
                    <Check className="w-4 h-4 text-orange-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            )}

            {config.contact_github && (
              <a
                href={config.contact_github}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl bg-elevated/70 border border-rule hover:border-orange-500/45 hover:shadow-[0_0_14px_-5px_var(--neon-orange)] px-4 py-3 transition-all group"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-ink">
                  <Github className="w-4 h-4 text-orange-500" />
                  GitHub
                </span>
                <ArrowUpRight className="w-4 h-4 text-ink-muted group-hover:text-accent transition-colors" />
              </a>
            )}

            {config.contact_linkedin && (
              <a
                href={config.contact_linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl bg-elevated/70 border border-rule hover:border-cyan-500/45 hover:shadow-[0_0_14px_-5px_var(--neon-cyan)] px-4 py-3 transition-all group"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-ink">
                  <Linkedin className="w-4 h-4 text-cyan-500" />
                  LinkedIn
                </span>
                <ArrowUpRight className="w-4 h-4 text-ink-muted group-hover:text-cyan-500 transition-colors" />
              </a>
            )}

            {config.pgp_fingerprint && (
              <div className="rounded-xl bg-emerald-500/[0.08] border border-emerald-500/25 px-4 py-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    <KeyRound className="w-3.5 h-3.5" />
                    PGP Fingerprint
                  </span>
                  <div className="flex items-center gap-2">
                    {config.pgp_key_url && (
                      <a
                        href={config.pgp_key_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline"
                      >
                        Key ↗
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => copyValue(config.pgp_fingerprint, 'pgp')}
                      aria-label="Copy PGP fingerprint"
                      className="p-1 rounded text-ink-secondary hover:text-emerald-500"
                    >
                      {copiedKey === 'pgp' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <p className="font-mono text-[11px] text-ink-secondary break-all">
                  {config.pgp_fingerprint}
                </p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-rule flex items-center justify-between text-xs font-mono text-ink-muted">
            <a
              href="/.well-known/security.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-emerald-500 transition-colors"
            >
              <Shield className="w-3.5 h-3.5 text-emerald-500" />
              security.txt
            </a>
            <span>RFC 9116</span>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="md:col-span-7 card-elevated card-neon rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contact-website">Website</label>
            <input
              id="contact-website"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label={t('İsim', 'Name')}
              placeholder={t('Adın Soyadın', 'Your Name')}
              required
              minLength={2}
              maxLength={100}
              autoComplete="name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Input
              label={t('E-posta', 'Email')}
              type="email"
              placeholder="name@example.com"
              required
              maxLength={254}
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>

          <Textarea
            label={t('Mesaj', 'Message')}
            placeholder={t('Kısaca bahsedebilirsin...', 'Write your message...')}
            required
            minLength={5}
            maxLength={5000}
            value={form.message}
            onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
          />

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={loading} size="lg">
              <Send className="w-4 h-4" />
              {loading ? t('Gönderiliyor...', 'Sending...') : t('Gönder', 'Send Message')}
            </Button>
          </div>
        </form>
      </div>
    </section>
  )
}
