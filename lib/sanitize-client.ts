const ALLOWED_TAGS = new Set([
  'H1',
  'H2',
  'H3',
  'H4',
  'P',
  'BR',
  'HR',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'PRE',
  'CODE',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'S',
  'A',
  'IMG',
  'SPAN',
])

const DROP_WITH_CONTENT = new Set([
  'SCRIPT',
  'STYLE',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'SVG',
  'MATH',
  'TEMPLATE',
])

function isSafeHref(url: string | null): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (!trimmed) return null
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed
  try {
    const u = new URL(trimmed)
    return u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'mailto:'
      ? trimmed
      : null
  } catch {
    return null
  }
}

function isSafeImgSrc(url: string | null): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (!trimmed) return null
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed
  try {
    const u = new URL(trimmed)
    return u.protocol === 'http:' || u.protocol === 'https:' ? trimmed : null
  } catch {
    return null
  }
}

function cleanNode(node: Node, doc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return doc.createTextNode(node.textContent || '')
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null
  }

  const el = node as Element
  const tag = el.tagName.toUpperCase()

  if (DROP_WITH_CONTENT.has(tag)) return null

  if (!ALLOWED_TAGS.has(tag)) {
    const frag = doc.createDocumentFragment()
    el.childNodes.forEach((child) => {
      const cleaned = cleanNode(child, doc)
      if (cleaned) frag.appendChild(cleaned)
    })
    return frag
  }

  const cleanEl = doc.createElement(tag.toLowerCase())

  if (tag === 'A') {
    const href = isSafeHref(el.getAttribute('href'))
    if (href) {
      cleanEl.setAttribute('href', href)
      cleanEl.setAttribute('target', '_blank')
      cleanEl.setAttribute('rel', 'noopener noreferrer')
    }
    const title = el.getAttribute('title')
    if (title) cleanEl.setAttribute('title', title.slice(0, 200))
  } else if (tag === 'IMG') {
    const src = isSafeImgSrc(el.getAttribute('src'))
    if (!src) return null
    cleanEl.setAttribute('src', src)
    const alt = el.getAttribute('alt')
    if (alt) cleanEl.setAttribute('alt', alt.slice(0, 200))
    const title = el.getAttribute('title')
    if (title) cleanEl.setAttribute('title', title.slice(0, 200))
  } else if (tag === 'CODE' || tag === 'PRE') {
    const cls = el.getAttribute('class')
    if (cls) cleanEl.setAttribute('class', cls.slice(0, 100))
  }

  el.childNodes.forEach((child) => {
    const cleaned = cleanNode(child, doc)
    if (cleaned) cleanEl.appendChild(cleaned)
  })

  return cleanEl
}

export function sanitizePreviewHtml(dirty: string | null | undefined): string {
  if (!dirty) return ''
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') return ''
  const doc = new DOMParser().parseFromString(dirty, 'text/html')
  const container = doc.createElement('div')
  doc.body.childNodes.forEach((child) => {
    const cleaned = cleanNode(child, doc)
    if (cleaned) container.appendChild(cleaned)
  })
  return container.innerHTML
}
