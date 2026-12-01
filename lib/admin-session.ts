export const ADMIN_SESSION_COOKIE = 'cica_admin_sess'
export const ADMIN_IDLE_TIMEOUT_MS = 30 * 60 * 1000 // 30 minutes idle timeout
export const ADMIN_ABSOLUTE_TIMEOUT_MS = 8 * 60 * 60 * 1000 // 8 hours absolute max session

export type AdminSessionPayload = {
  email: string
  issuedAt: number
  lastActive: number
}

const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder()

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  ).trim()
}

function toBase64Url(input: string): string {
  const bytes = textEncoder.encode(input)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(b64u: string): string | null {
  try {
    const padded = b64u.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64u.length % 4)) % 4)
    const binary = atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return textDecoder.decode(bytes)
  } catch {
    return null
  }
}

async function signHmacHex(data: string, secret: string): Promise<string | null> {
  if (!secret) return null
  const subtle = globalThis.crypto?.subtle
  if (!subtle) return null

  const key = await subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await subtle.sign('HMAC', key, textEncoder.encode(data))
  const bytes = new Uint8Array(signature)
  let hex = ''
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0')
  }
  return hex
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

export async function createAdminSessionToken(
  email: string,
  now = Date.now()
): Promise<string | null> {
  const secret = getSigningSecret()
  if (!secret || !email) return null
  const emailB64 = toBase64Url(email.trim().toLowerCase())
  const payload = `${emailB64}.${now}.${now}`
  const hmac = await signHmacHex(payload, secret)
  if (!hmac) return null
  return `${payload}.${hmac}`
}

export async function refreshAdminSessionToken(
  session: Pick<AdminSessionPayload, 'email' | 'issuedAt'>,
  now = Date.now()
): Promise<string | null> {
  const secret = getSigningSecret()
  if (!secret || !session.email) return null
  const emailB64 = toBase64Url(session.email.trim().toLowerCase())
  const payload = `${emailB64}.${session.issuedAt}.${now}`
  const hmac = await signHmacHex(payload, secret)
  if (!hmac) return null
  return `${payload}.${hmac}`
}

export async function verifyAdminSessionToken(
  token: string | undefined,
  now = Date.now()
): Promise<AdminSessionPayload | null> {
  if (!token) return null
  const secret = getSigningSecret()
  if (!secret) return null

  const parts = token.split('.')
  if (parts.length !== 4) return null

  const [emailB64, issuedAtStr, lastActiveStr, sigHex] = parts
  const issuedAt = Number(issuedAtStr)
  const lastActive = Number(lastActiveStr)

  if (
    !Number.isFinite(issuedAt) ||
    !Number.isFinite(lastActive) ||
    issuedAt <= 0 ||
    lastActive <= 0
  ) {
    return null
  }

  // Enforce idle timeout (30m), absolute timeout (8h), and guard against future-dated timestamps
  if (lastActive > now + 60_000) return null
  if (now - lastActive > ADMIN_IDLE_TIMEOUT_MS) return null
  if (now - issuedAt > ADMIN_ABSOLUTE_TIMEOUT_MS) return null

  const expectedSig = await signHmacHex(`${emailB64}.${issuedAtStr}.${lastActiveStr}`, secret)
  if (!expectedSig || !timingSafeEqualStr(sigHex.toLowerCase(), expectedSig)) {
    return null
  }

  const email = fromBase64Url(emailB64)
  if (!email) return null

  const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  if (allowedEmail && email.toLowerCase() !== allowedEmail) {
    return null
  }

  return { email, issuedAt, lastActive }
}

/**
 * Intentionally omits `maxAge` and `expires` so the browser stores this as a
 * session cookie and purges it automatically when the browser closes.
 */
export function getAdminSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  }
}

/**
 * Converts Supabase `sb-*` auth cookies into HttpOnly session-only cookies
 * (strips persistent `maxAge` / `expires`) so neither XSS nor reopening the
 * browser preserves an active admin session.
 */
export function toSessionCookieOptions(
  value: string,
  options: Record<string, any> = {}
): Record<string, any> {
  const isClearing = value === '' || options.maxAge === 0
  const next: Record<string, any> = {
    ...options,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: options.path || '/',
  }

  if (isClearing) {
    next.maxAge = 0
    delete next.expires
  } else {
    delete next.maxAge
    delete next.expires
  }

  return next
}
