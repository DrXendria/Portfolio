function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function cleanEnv(value: string | undefined): string {
  return (value || '').trim().replace(/^["']|["']$/g, '').trim()
}

function getTelegramCreds() {
  const token = cleanEnv(process.env.TELEGRAM_BOT_TOKEN).replace(/^bot(?=\d+:)/i, '')
  const chatId = cleanEnv(process.env.TELEGRAM_CHAT_ID)
  return { token, chatId }
}

export function isTelegramConfigured(): boolean {
  const { token, chatId } = getTelegramCreds()
  return Boolean(token && chatId)
}

export async function sendTelegramMessage(htmlText: string): Promise<{
  sent: boolean
  error?: string
}> {
  const { token, chatId } = getTelegramCreds()
  if (!token || !chatId) {
    return { sent: false, error: 'Telegram env variables not configured' }
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: htmlText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    })

    if (!res.ok) {
      const errText = await res.text().catch(() => 'Telegram API error')
      return { sent: false, error: errText }
    }

    return { sent: true }
  } catch (e: any) {
    return { sent: false, error: e?.message || 'Network error' }
  }
}

export async function notifyNewContactMessage(msg: {
  name: string
  email: string
  message: string
}) {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://emircica.vercel.app'
  ).replace(/\/$/, '')
  const preview =
    msg.message.length > 800 ? msg.message.slice(0, 800) + '...' : msg.message

  const lines = [
    '<b>📩 Yeni Portfolyo Mesajı</b>',
    '',
    `<b>Gönderen:</b> ${escapeHtml(msg.name)}`,
    `<b>E-posta:</b> ${escapeHtml(msg.email)}`,
    '',
    `<b>Mesaj:</b>\n${escapeHtml(preview)}`,
  ]

  if (siteUrl) {
    lines.push('', `<a href="${siteUrl}/admin/messages">Admin Panelde Aç →</a>`)
  }

  return sendTelegramMessage(lines.join('\n'))
}
