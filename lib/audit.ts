import { supabaseAdmin } from '@/lib/supabase-admin'

export async function logAudit(params: {
  action: string
  entity: string
  detail?: string
  actorEmail?: string | null
  ip?: string
}) {
  try {
    await supabaseAdmin.from('audit_logs').insert({
      action: params.action,
      entity: params.entity,
      detail: (params.detail || '').slice(0, 500),
      actor_email: params.actorEmail || 'admin',
      ip: params.ip || '',
    })
  } catch {
    // Gracefully ignore if audit_logs table is not created yet
  }
}
