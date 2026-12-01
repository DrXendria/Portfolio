'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Lock } from 'lucide-react'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const router = useRouter()

  useEffect(() => {
    const reason = new URLSearchParams(window.location.search).get('reason')
    if (reason === 'timeout' || reason === 'expired') {
      setNotice('Güvenlik nedeniyle oturumun sonlandırıldı. Lütfen tekrar giriş yap.')
    }
  }, [])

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
      try {
        sessionStorage.setItem('cica_admin_tab', '1')
      } catch {
        // Ignore storage restrictions
      }
      toast.success('Giriş başarılı')
      router.replace('/admin/dashboard')
      router.refresh()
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
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
              Admin Access
            </p>
            <h1 className="font-serif text-2xl text-ink">Giriş Yap</h1>
          </div>
        </div>

        {notice && (
          <div className="mb-4 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
            {notice}
          </div>
        )}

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
      </div>
    </main>
  )
}
