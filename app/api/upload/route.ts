import { randomUUID } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

const ALLOWED_FOLDERS = new Set(['projects', 'blog', 'about', 'cv'])
const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB
const MAX_PDF_BYTES = 10 * 1024 * 1024 // 10 MB

type DetectedFile = {
  ext: string
  contentType: string
  kind: 'image' | 'pdf'
}

/**
 * Inspect actual magic bytes rather than trusting client-supplied MIME type or filename.
 * SVG is intentionally excluded to eliminate stored-XSS risk on the storage origin.
 */
function detectMagicType(buf: Buffer): DetectedFile | null {
  if (buf.length < 12) return null

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: 'png', contentType: 'image/png', kind: 'image' }
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', contentType: 'image/jpeg', kind: 'image' }
  }

  // GIF: GIF87a or GIF89a
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return { ext: 'gif', contentType: 'image/gif', kind: 'image' }
  }

  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', contentType: 'image/webp', kind: 'image' }
  }

  // AVIF: ....ftypavif or ....ftypavis
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buf.subarray(8, 12).toString('ascii')
    if (brand === 'avif' || brand === 'avis') {
      return { ext: 'avif', contentType: 'image/avif', kind: 'image' }
    }
  }

  // PDF: %PDF-
  if (buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { ext: 'pdf', contentType: 'application/pdf', kind: 'pdf' }
  }

  return null
}

export async function POST(req: NextRequest) {
  const { user, response } = await requireAdmin()
  if (response) return response

  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return NextResponse.json({ error: 'Geçersiz dosya isteği' }, { status: 400 })
  }

  const folder = String(formData.get('folder') || '').trim()
  if (!ALLOWED_FOLDERS.has(folder)) {
    return NextResponse.json({ error: 'Geçersiz hedef klasör' }, { status: 400 })
  }

  const file = formData.get('file')
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'Dosya bulunamadı' }, { status: 400 })
  }

  const maxBytes = folder === 'cv' ? MAX_PDF_BYTES : MAX_IMAGE_BYTES
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024))
    return NextResponse.json(
      { error: `Dosya boyutu en fazla ${maxMb} MB olabilir` },
      { status: 413 }
    )
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const detected = detectMagicType(buffer)

  if (!detected) {
    return NextResponse.json(
      { error: 'Desteklenmeyen dosya formatı (yalnızca PNG, JPG, WebP, GIF, AVIF veya PDF)' },
      { status: 415 }
    )
  }

  if (folder === 'cv' && detected.kind !== 'pdf') {
    return NextResponse.json({ error: 'CV için yalnızca PDF dosyası yüklenebilir' }, { status: 415 })
  }

  if (folder !== 'cv' && detected.kind !== 'image') {
    return NextResponse.json(
      { error: 'Bu alana yalnızca görsel (PNG, JPG, WebP, GIF, AVIF) yüklenebilir' },
      { status: 415 }
    )
  }

  const filePath = `${folder}/${Date.now()}-${randomUUID().slice(0, 8)}.${detected.ext}`

  const { error } = await supabaseAdmin.storage.from('images').upload(filePath, buffer, {
    contentType: detected.contentType,
    upsert: false,
  })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const { data } = supabaseAdmin.storage.from('images').getPublicUrl(filePath)

  void logAudit({
    action: 'upload',
    entity: 'media',
    detail: filePath,
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  return NextResponse.json({ url: data.publicUrl, path: filePath })
}
