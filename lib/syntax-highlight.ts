function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

const KEYWORDS = new Set([
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'def',
  'default', 'delete', 'do', 'elif', 'else', 'enum', 'export', 'extends', 'false',
  'finally', 'fn', 'for', 'from', 'func', 'function', 'if', 'implements', 'import',
  'in', 'interface', 'is', 'lambda', 'let', 'match', 'new', 'None', 'not', 'null',
  'or', 'and', 'package', 'pass', 'private', 'protected', 'pub', 'public', 'raise',
  'readonly', 'return', 'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'UPDATE',
  'DELETE', 'CREATE', 'TABLE', 'ALTER', 'JOIN', 'ORDER', 'BY', 'LIMIT', 'VALUES',
  'static', 'struct', 'super', 'switch', 'this', 'throw', 'true', 'True', 'False',
  'try', 'type', 'typeof', 'undefined', 'use', 'var', 'void', 'while', 'with',
  'yield', 'echo', 'sudo', 'curl', 'grep', 'chmod', 'chown', 'git', 'docker', 'npm',
])

// Single-pass tokenizer so inserted HTML tags are never re-tokenized
const TOKEN_RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|--[^\n]*)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_][A-Za-z0-9_]*)\b/g

export function highlightCodeToHtml(raw: string): string {
  let out = ''
  let lastIndex = 0

  TOKEN_RE.lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = TOKEN_RE.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      out += escapeHtml(raw.slice(lastIndex, match.index))
    }

    const [full, comment, str, num, ident] = match
    if (comment) {
      out += `<span class="hl-comment">${escapeHtml(comment)}</span>`
    } else if (str) {
      out += `<span class="hl-string">${escapeHtml(str)}</span>`
    } else if (num) {
      out += `<span class="hl-number">${escapeHtml(num)}</span>`
    } else if (ident) {
      const nextChar = raw[TOKEN_RE.lastIndex]
      if (KEYWORDS.has(ident)) {
        out += `<span class="hl-keyword">${escapeHtml(ident)}</span>`
      } else if (nextChar === '(') {
        out += `<span class="hl-fn">${escapeHtml(ident)}</span>`
      } else if (/^[A-Z][A-Za-z0-9_]*$/.test(ident)) {
        out += `<span class="hl-type">${escapeHtml(ident)}</span>`
      } else {
        out += escapeHtml(full)
      }
    }

    lastIndex = TOKEN_RE.lastIndex
  }

  if (lastIndex < raw.length) {
    out += escapeHtml(raw.slice(lastIndex))
  }

  return out
}
