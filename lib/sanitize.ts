import sanitizeHtmlLib from 'sanitize-html'

const RICH_HTML_OPTIONS: sanitizeHtmlLib.IOptions = {
  allowedTags: [
    'h1',
    'h2',
    'h3',
    'h4',
    'p',
    'br',
    'hr',
    'ul',
    'ol',
    'li',
    'blockquote',
    'pre',
    'code',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'a',
    'img',
    'span',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    code: ['class'],
    pre: ['class'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: {
    img: ['http', 'https'],
  },
  transformTags: {
    a: sanitizeHtmlLib.simpleTransform('a', {
      rel: 'noopener noreferrer',
      target: '_blank',
    }),
  },
}

const INLINE_HTML_OPTIONS: sanitizeHtmlLib.IOptions = {
  allowedTags: ['strong', 'b', 'em', 'i', 'code', 'br', 'a', 'span'],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  transformTags: {
    a: sanitizeHtmlLib.simpleTransform('a', {
      rel: 'noopener noreferrer',
      target: '_blank',
    }),
  },
}

export function sanitizeRichHtml(dirty: string | null | undefined): string {
  if (!dirty) return ''
  return sanitizeHtmlLib(dirty, RICH_HTML_OPTIONS)
}

export function sanitizeInlineHtml(dirty: string | null | undefined): string {
  if (!dirty) return ''
  return sanitizeHtmlLib(dirty, INLINE_HTML_OPTIONS)
}

export function stripHtml(html: string | null | undefined): string {
  if (!html) return ''
  return sanitizeHtmlLib(html, { allowedTags: [], allowedAttributes: {} }).trim()
}
