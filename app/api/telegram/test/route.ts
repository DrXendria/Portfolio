import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { isTelegramConfigured, sendTelegramMessage } from '@/lib/telegram'

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  return NextResponse.json({ configured: isTelegramConfigured() })
}

export async function POST() {
  const { response } = await requireAdmin()
  if (response) return response

  if (!isTelegramConfigured()) {
    return NextResponse.json(
      { error: 'TELEGRAM_BOT_TOKEN ve TELEGRAM_CHAT_ID tanımlı değil.' },
      { status: 400 }
    )
  }

  const result = await sendTelegramMessage(
    '<b>✅ Portfolio Telegram Testi</b>\n\nBildirim bağlantısı sorunsuz çalışıyor!'
  )

  if (!result.sent) {
    const rawToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim()
    const hint = rawToken ? ` (sunucudaki token sonu: ...${rawToken.slice(-4)})` : ''
    return NextResponse.json(
      { error: `${result.error || 'Telegram gönderimi başarısız'}${hint}` },
      { status: 502 }
    )
  }

  return NextResponse.json({ ok: true })
}
