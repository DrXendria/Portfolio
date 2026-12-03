'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

type MfaChallenge = {
  factorId: string
  challengeId: string
}

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mfaStep, setMfaStep] = useState<MfaChallenge | null>(null)
  const [totpCode, setTotpCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const router = useRouter()

  useEffect(() => {
    const reason = new URLSearchParams(window.location.search).get('reason')
    if (reason === 'timeout' || reason === 'expired') {
      setNotice('Güvenlik nedeniyle oturumun sonlandırıldı. Lütfen tekrar giriş yap.')
    }
  }, [])

  const finishLogin = () => {
    try {
      sessionStorage.setItem('cica_admin_tab', '1')
    } catch {
      // Ignore storage restrictions
    }
    toast.success('Giriş başarılı')
    router.replace('/admin/dashboard')
    router.refresh()
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) return
    setLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Giriş başarısız')
        setLoading(false)
        return
      }
      if (data.mfaRequired && data.factorId && data.challengeId) {
        setMfaStep({ factorId: data.factorId, challengeId: data.challengeId })
        setTotpCode('')
        setLoading(false)
        return
      }
      finishLogin()
    } catch {
      toast.error('Bağlantı hatası')
      setLoading(false)
    }
  }

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mfaStep) return
    const cleaned = totpCode.replace(/\s+/g, '')
    if (!/^\d{6}$/.test(cleaned)) {
      toast.error('6 haneli doğrulama kodunu gir')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/mfa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          factorId: mfaStep.factorId,
          challengeId: mfaStep.challengeId,
          code: cleaned,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || 'Kod doğrulanamadı')
        setLoading(false)
        return
      }
      finishLogin()
    } catch {
      toast.error('Bağlantı hatası')
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-paper flex items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-xl border border-rule-strong bg-card p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-md bg-accent-soft text-accent flex items-center justify-center">
            {mfaStep ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
              {mfaStep ? 'Two-Factor Auth' : 'Admin Access'}
            </p>
            <h1 className="font-serif text-2xl text-ink">
              {mfaStep ? '2FA Doğrulaması' : 'Giriş Yap'}
            </h1>
          </div>
        </div>

        {notice && !mfaStep && (
          <div className="mb-4 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
            {notice}
          </div>
        )}

        {mfaStep ? (
          <form onSubmit={handleMfaVerify} className="space-y-4">
            <p className="text-xs text-ink-secondary leading-relaxed">
              Authenticator uygulamasındaki 6 haneli tek kullanımlık kodu gir.
            </p>
            <Input
              label="Doğrulama Kodu"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              required
              autoFocus
              autoComplete="one-time-code"
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="font-mono tracking-[0.3em] text-center text-base"
            />
            <Button type="submit" disabled={loading || totpCode.length !== 6} className="w-full mt-2">
              {loading ? 'Doğrulanıyor...' : 'Doğrula ve Giriş Yap'}
            </Button>
            <button
              type="button"
              onClick={() => {
                setMfaStep(null)
                setTotpCode('')
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-ink-muted hover:text-ink py-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Geri dön
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              label="E-posta"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Şifre"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit" disabled={loading} className="w-full mt-2">
              {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
            </Button>
          </form>
        )}
      </div>
    </main>
  )
}
