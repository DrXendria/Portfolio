'use client'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Button from '@/components/ui/Button'
import { formatDate } from '@/lib/utils'
import type { Message } from '@/lib/supabase'

export default function AdminMessages() {
  const [messages, setMessages] = useState<Message[]>([])
  const [selected, setSelected] = useState<Message | null>(null)

  const load = () =>
    fetch('/api/messages')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setMessages(Array.isArray(d) ? d : []))

  useEffect(() => {
    load()
  }, [])

  const markRead = async (id: string) => {
    await fetch(`/api/messages/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ read: true }),
    })
    load()
  }

  const del = async (id: string) => {
    if (!confirm('Bu mesajı silmek istiyor musun?')) return
    const res = await fetch(`/api/messages/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Silindi')
      setSelected(null)
      load()
    } else {
      toast.error('Silinemedi')
    }
  }

  const open = (m: Message) => {
    setSelected(m)
    if (!m.read) markRead(m.id)
  }

  const unread = messages.filter((m) => !m.read).length

  return (
    <div className="p-6 sm:p-8 max-w-5xl">
      <div className="mb-8">
        <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">Inbox</p>
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-3xl text-ink">Mesajlar</h1>
          {unread > 0 && (
            <span className="font-mono text-xs px-2.5 py-0.5 rounded-full border border-accent/40 bg-accent-soft text-accent">
              {unread} okunmadı
            </span>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-12 gap-6">
        <div className="md:col-span-5 space-y-2">
          {messages.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => open(m)}
              className={`w-full text-left rounded-lg border px-4 py-3.5 transition-colors ${
                selected?.id === m.id
                  ? 'border-accent bg-accent-soft'
                  : m.read
                    ? 'border-rule bg-card hover:border-rule-strong'
                    : 'border-rule-strong bg-elevated/60 hover:border-ink/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span
                  className={`font-serif text-base ${m.read ? 'text-ink-secondary' : 'text-ink font-medium'}`}
                >
                  {m.name}
                </span>
                {!m.read && <span className="w-2 h-2 rounded-full bg-accent shrink-0" />}
              </div>
              <p className="font-mono text-xs text-ink-muted truncate">{m.email}</p>
              <p className="text-xs text-ink-secondary mt-1.5 truncate">{m.message}</p>
              <p className="font-mono text-[11px] text-ink-muted mt-2">
                {formatDate(m.created_at)}
              </p>
            </button>
          ))}
          {messages.length === 0 && (
            <p className="font-mono text-xs text-ink-muted py-10 text-center">
              Henüz mesaj yok.
            </p>
          )}
        </div>

        <div className="md:col-span-7">
          {selected ? (
            <div className="rounded-lg border border-rule bg-card p-6">
              <div className="flex justify-between items-start gap-4 mb-5 pb-5 border-b border-rule">
                <div>
                  <h2 className="font-serif text-2xl text-ink">{selected.name}</h2>
                  <a
                    href={`mailto:${selected.email}`}
                    className="font-mono text-xs text-accent hover:underline"
                  >
                    {selected.email}
                  </a>
                </div>
                <Button size="sm" variant="danger" onClick={() => del(selected.id)}>
                  Sil
                </Button>
              </div>
              <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-wrap">
                {selected.message}
              </p>
              <p className="font-mono text-xs text-ink-muted mt-6">
                {formatDate(selected.created_at)}
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-rule-strong py-16 text-center">
              <p className="font-mono text-xs text-ink-muted">
                Okumak için soldan bir mesaj seç
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
