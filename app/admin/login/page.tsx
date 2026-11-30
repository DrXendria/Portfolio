'use client'
import { useState } from 'react'
import { createBrowserSupabase } from '@/lib/supabase-browser'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Lock } from 'lucide-react'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) return
    setLoading(true)
    const sb = createBrowserSupabase()
    const { error } = await sb.auth.signInWithPassword({ email, password })
    if (error) {
      const msg = error.message.toLowerCase().includes('rate limit')
        ? 'Çok fazla istek yapıldı, 1-2 dakika bekleyip tekrar dene.'
        : 'Giriş başarısız: ' + error.message
      toast.error(msg)
      setLoading(false)
      return
    }
    toast.success('Giriş başarılı')
    router.replace('/admin/dashboard')
    router.refresh()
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

        <form onSubmit={handleLogin} className="space-y-4">
          <Input
            label="E-posta"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@example.com"
          />
          <Input
            label="Şifre"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          <Button type="submit" disabled={loading} className="w-full mt-2">
            {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </Button>
        </form>
      </div>
    </main>
  )
}
