'use client'
import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import Button from '@/components/ui/Button'
import type { AuditLog } from '@/lib/supabase'

const ACTION_COLORS: Record<string, string> = {
  create: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  update: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
  delete: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/30',
  reorder: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/30',
  backup: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
}

export default function AdminAudit() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [missingTable, setMissingTable] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const r = await fetch('/api/audit')
    const d = r.ok ? await r.json() : { logs: [] }
    setMissingTable(Boolean(d?.missingTable))
    setLogs(Array.isArray(d?.logs) ? d.logs : [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <div className="p-6 sm:p-8 max-w-5xl">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted mb-1">
            Security
          </p>
          <h1 className="font-display text-3xl font-bold text-ink">Audit Log</h1>
        </div>
        <Button size="sm" variant="ghost" onClick={load} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Yenile
        </Button>
      </div>

      {missingTable && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-5 mb-6 text-sm text-amber-700 dark:text-amber-300">
          `audit_logs` tablosu henüz Supabase veritabanında oluşturulmamış. Verdiğim SQL
          kodunu Supabase SQL Editor&apos;da çalıştırdığında tüm admin işlemleri otomatik
          kaydedilmeye başlar.
        </div>
      )}

      {loading ? (
        <p className="font-mono text-xs text-ink-muted py-12 text-center">Yükleniyor...</p>
      ) : logs.length === 0 ? (
        <p className="font-mono text-xs text-ink-muted py-12 text-center">
          Henüz kayıtlı işlem yok.
        </p>
      ) : (
        <div className="rounded-xl border border-rule bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-rule bg-elevated/50 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Zaman</th>
                  <th className="px-4 py-3">İşlem</th>
                  <th className="px-4 py-3">Bölüm</th>
                  <th className="px-4 py-3">Detay</th>
                  <th className="px-4 py-3">Kullanıcı / IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-elevated/35">
                    <td className="px-4 py-3 font-mono text-xs text-ink-muted whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('tr-TR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-mono text-[11px] px-2 py-0.5 rounded border ${
                          ACTION_COLORS[log.action] || 'border-rule text-ink-secondary'
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink">{log.entity}</td>
                    <td className="px-4 py-3 text-xs text-ink-secondary max-w-xs truncate">
                      {log.detail || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                      {log.actor_email}
                      {log.ip ? ` · ${log.ip}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
