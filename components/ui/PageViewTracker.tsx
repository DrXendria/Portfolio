'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const TRACKED_PAGES = new Set([
  '/',
  '/about',
  '/projects',
  '/blog',
  '/publications',
  '/skills',
  '/contact',
  '/terminal',
  '/resume',
])

export default function PageViewTracker() {
  const pathname = usePathname()

  useEffect(() => {
    if (!pathname || !TRACKED_PAGES.has(pathname)) return
    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'page', path: pathname }),
    }).catch(() => {})
  }, [pathname])

  return null
}
