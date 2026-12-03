'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, Moon, Sun, Terminal, X } from 'lucide-react'
import { useLocale, useTheme } from '@/app/providers'

const navLinks = {
  tr: [
    { href: '/about', label: 'Hakkımda' },
    { href: '/projects', label: 'Projeler' },
    { href: '/blog', label: 'Blog' },
    { href: '/skills', label: 'Yetenekler' },
    { href: '/contact', label: 'İletişim' },
  ],
  en: [
    { href: '/about', label: 'About' },
    { href: '/projects', label: 'Projects' },
    { href: '/blog', label: 'Blog' },
    { href: '/skills', label: 'Skills' },
    { href: '/contact', label: 'Contact' },
  ],
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { locale, setLocale, hasPublications } = useLocale()
  const { theme, toggleTheme } = useTheme()
  const pathname = usePathname()

  const links = hasPublications
    ? [
        ...navLinks[locale].slice(0, 3),
        { href: '/publications', label: locale === 'en' ? 'Publications' : 'Yayınlar' },
        ...navLinks[locale].slice(3),
      ]
    : navLinks[locale]

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`)

  return (
    <header className="sticky top-0 z-50 bg-paper/80 backdrop-blur-xl border-b border-rule">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-accent focus:text-white focus:text-sm focus:font-medium focus:shadow-lg"
      >
        {locale === 'en' ? 'Skip to content' : 'İçeriğe geç'}
      </a>
      <nav className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="Ana Sayfa"
          className="inline-flex items-center shrink-0 transition-transform hover:scale-105"
        >
          <img
            src="/brand-logo.png"
            alt="CICA"
            width={36}
            height={40}
            className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(255,123,28,0.35)]"
          />
        </Link>

        {/* Clean nav links with subtle neon active underline */}
        <ul className="hidden md:flex items-center gap-7">
          {links.map((l) => {
            const active = isActive(l.href)
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={`relative text-sm py-1 transition-colors ${
                    active
                      ? 'text-accent font-semibold after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-[2px] after:rounded-full after:bg-accent after:shadow-[0_0_10px_var(--neon-orange)]'
                      : 'text-ink-secondary hover:text-ink font-medium'
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            )
          })}
        </ul>

        {/* Terminal + Locale + Theme */}
        <div className="flex items-center gap-2">
          <Link
            href="/terminal"
            aria-label="Terminal"
            title={locale === 'tr' ? 'İnteraktif Terminal' : 'Interactive Terminal'}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-all ${
              isActive('/terminal')
                ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-500 dark:text-cyan-400 shadow-[0_0_14px_-4px_rgba(6,182,212,0.7)]'
                : 'bg-card border-rule text-ink-secondary hover:text-cyan-500 hover:border-cyan-500/45 hover:shadow-[0_0_14px_-4px_rgba(6,182,212,0.5)]'
            }`}
          >
            <Terminal className="w-4 h-4" />
          </Link>

          <button
            type="button"
            onClick={() => setLocale(locale === 'tr' ? 'en' : 'tr')}
            aria-label="Dil değiştir"
            title={locale === 'tr' ? 'Switch to English' : "Türkçe'ye geç"}
            className="px-2.5 py-1.5 rounded-lg bg-card border border-rule text-ink-secondary hover:text-accent hover:border-orange-500/45 hover:shadow-[0_0_14px_-4px_var(--neon-orange)] transition-all font-mono text-xs font-semibold uppercase"
          >
            {locale === 'tr' ? 'EN' : 'TR'}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Açık tema' : 'Koyu tema'}
            title={theme === 'dark' ? 'Açık tema' : 'Koyu tema'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-card border border-rule text-ink-secondary hover:border-orange-500/45 hover:shadow-[0_0_14px_-4px_var(--neon-orange)] transition-all"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.65)]" />
            ) : (
              <Moon className="w-4 h-4 text-orange-600 drop-shadow-[0_0_6px_rgba(255,90,0,0.4)]" />
            )}
          </button>

          <button
            type="button"
            aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg bg-card border border-rule text-ink-secondary hover:text-ink"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="md:hidden border-t border-rule bg-paper/95 backdrop-blur-xl">
          <div className="max-w-5xl mx-auto px-6 py-3 flex flex-col gap-1">
            {links.map((l) => {
              const active = isActive(l.href)
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-accent-soft text-accent'
                      : 'text-ink-secondary hover:text-ink hover:bg-elevated'
                  }`}
                >
                  {l.label}
                </Link>
              )
            })}
            <Link
              href="/terminal"
              className={`px-3 py-2.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors ${
                isActive('/terminal')
                  ? 'bg-cyan-500/15 text-cyan-500 dark:text-cyan-400'
                  : 'text-ink-secondary hover:text-ink hover:bg-elevated'
              }`}
            >
              <Terminal className="w-4 h-4" />
              Terminal
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
