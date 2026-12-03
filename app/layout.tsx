import type { Metadata } from 'next'
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'
import { LocaleProvider } from './providers'
import PageViewTracker from '@/components/ui/PageViewTracker'
import { hasAnyPublications } from '@/lib/data'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-sans',
  display: 'swap',
})

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-display',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-mono',
  display: 'swap',
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://emircica.vercel.app'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Emir Cica — Cybersecurity & Web Developer',
    template: '%s · Emir Cica',
  },
  description:
    'Emir Cica — Cybersecurity Enthusiast & Full-Stack Web Developer building secure, fast, and modern web applications.',
  keywords: ['Emir Cica', 'cybersecurity', 'web developer', 'full stack', 'portfolio', 'Next.js'],
  openGraph: {
    type: 'website',
    locale: 'tr_TR',
    alternateLocale: 'en_US',
    siteName: 'Emir Cica',
    title: 'Emir Cica — Cybersecurity & Web Developer',
    description:
      'Cybersecurity Enthusiast & Full-Stack Web Developer building secure, fast, and modern web applications.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Emir Cica — Cybersecurity & Web Developer',
    description:
      'Cybersecurity Enthusiast & Full-Stack Web Developer building secure, fast, and modern web applications.',
  },
  icons: {
    icon: [{ url: '/icon.png', sizes: '48x48' }],
  },
  alternates: {
    types: {
      'application/rss+xml': `${siteUrl}/rss.xml`,
    },
  },
}

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('portfolio-theme');
    var theme = (saved === 'dark' || saved === 'light')
      ? saved
      : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  } catch (e) {}
})();
`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const hasPublications = await hasAnyPublications().catch(() => false)

  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
      </head>
      <body className="font-sans bg-paper text-ink antialiased">
        <LocaleProvider hasPublications={hasPublications}>
          <PageViewTracker />
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: 'var(--bg-card)',
                color: 'var(--ink)',
                border: '1px solid var(--rule-strong)',
                fontSize: '13px',
                borderRadius: '10px',
              },
            }}
          />
          <Analytics />
          <SpeedInsights />
        </LocaleProvider>
      </body>
    </html>
  )
}
