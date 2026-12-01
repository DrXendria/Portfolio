import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

const FOLDERS = ['projects', 'blog', 'about', 'cv']

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const allFiles: {
    path: string
    name: string
    folder: string
    url: string
    size: number
    created_at: string
    mimetype: string
  }[] = []

  await Promise.all(
    FOLDERS.map(async (folder) => {
      const { data, error } = await supabaseAdmin.storage
        .from('images')
        .list(folder, { limit: 200, sortBy: { column: 'created_at', order: 'desc' } })

      if (error || !Array.isArray(data)) return

      for (const file of data) {
        if (!file.id || !file.name || file.name === '.emptyFolderPlaceholder') continue
        const fullPath = `${folder}/${file.name}`
        const { data: pub } = supabaseAdmin.storage.from('images').getPublicUrl(fullPath)
        allFiles.push({
          path: fullPath,
          name: file.name,
          folder,
          url: pub.publicUrl,
          size: Number((file.metadata as any)?.size) || 0,
          mimetype: String((file.metadata as any)?.mimetype || ''),
          created_at: file.created_at || file.updated_at || '',
        })
      }
    })
  )

  allFiles.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
  return NextResponse.json(allFiles)
}

export async function DELETE(req: NextRequest) {
  const { user, response } = await requireAdmin()
  if (response) return response

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const filePath = typeof body?.path === 'string' ? body.path.trim() : ''
  const folder = filePath.split('/')[0]

  if (
    !filePath ||
    filePath.includes('..') ||
    !FOLDERS.includes(folder) ||
    filePath.split('/').length !== 2
  ) {
    return NextResponse.json({ error: 'Invalid file path' }, { status: 400 })
  }

  const { error } = await supabaseAdmin.storage.from('images').remove([filePath])
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await logAudit({
    action: 'delete',
    entity: 'media',
    detail: filePath,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  return NextResponse.json({ ok: true })
}
