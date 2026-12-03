'use client'
import { useEffect, useState } from 'react'
import Image from 'next/image'
import { ArrowRight, Download, Github, Linkedin, Mail, MapPin } from 'lucide-react'
import Button from '@/components/ui/Button'
import { useLocale } from '@/app/providers'
import { formatTimezoneLocation, isOptimizableImageUrl } from '@/lib/utils'
import type { SiteConfig } from '@/lib/supabase'

type Props = { config: SiteConfig }

export default function HeroSection({ config }: Props) {
  const { locale } = useLocale()
  const [clock, setClock] = useState('')
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  const tz = config.hero_timezone || 'Europe/Istanbul'
  const showClock = tz !== 'off'
  const fallbackLocation = formatTimezoneLocation(tz, locale)
  const customLocation =
    locale === 'en'
      ? config.hero_location_en?.trim() || config.hero_location?.trim() || ''
      : config.hero_location?.trim() || ''
  const locationText = customLocation || fallbackLocation

  useEffect(() => {
    if (!showClock) {
      setClock('')
      return
    }
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-GB', {
          timeZone: tz,
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date())
        setClock(formatted)
      } catch {
        setClock('')
      }
    }
    updateClock()
    const timer = setInterval(updateClock, 30000)
    return () => clearInterval(timer)
  }, [tz, showClock])

  const fullName = `${config.hero_name || 'Emir'} ${config.hero_surname || 'Cica'}`.trim()
  const role =
    locale === 'en'
      ? config.hero_title_en || config.hero_title || 'Cybersecurity & Web Developer'
      : config.hero_title || 'Siber Güvenlik & Web Geliştirici'

  const desc =
    locale === 'en'
      ? config.hero_desc_en ||
        config.hero_desc ||
        'I build fast, reliable web applications and care deeply about keeping them secure.'
      : config.hero_desc ||
        'Hızlı, güvenilir web uygulamaları geliştiriyor ve işin güvenlik tarafıyla yakından ilgileniyorum.'

  return (
    <section className="relative overflow-hidden">
      {/* Subtle dual-tone neon edge ambiance (orange + electric cyan) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-orange-500/15 dark:bg-orange-500/20 blur-[110px]" />
        <div className="absolute -bottom-28 -left-24 w-[380px] h-[380px] rounded-full bg-cyan-500/12 dark:bg-cyan-400/15 blur-[110px]" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-6 pt-14 pb-20 sm:pt-20 sm:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-7">
            {(locationText || clock) && (
              <div className="inline-flex items-center gap-2 rounded-full bg-card border border-orange-500/25 px-3.5 py-1.5 text-xs font-mono text-ink-secondary shadow-[0_0_16px_-6px_var(--neon-orange)] mb-6">
                <span className="w-2 h-2 rounded-full neon-dot-orange" />
                {locationText && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-accent" />
                    {locationText}
                  </span>
                )}
                {locationText && clock && <span aria-hidden="true">·</span>}
                {clock && <span className="tabular-nums">{clock}</span>}
              </div>
            )}

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-ink leading-[1.08]">
              {fullName}
            </h1>

            <p className="font-display text-lg sm:text-xl font-bold neon-text-accent mt-3">
              {role}
            </p>

            <div
              className="mt-5 text-base sm:text-[17px] text-ink-secondary leading-[1.75] max-w-xl [&_strong]:text-ink [&_strong]:font-semibold [&_a]:text-accent [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: desc }}
            />

            <div className="flex flex-wrap items-center gap-3 mt-8">
              <Button href="/projects" size="lg">
                {t('Projelerime Göz At', 'See My Work')}
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button href="/contact" variant="ghost" size="lg">
                {t('İletişime Geç', 'Contact Me')}
              </Button>
              {config.cv_url && (
                <a
                  href={config.cv_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-ink-secondary hover:text-accent transition-colors"
                >
                  <Download className="w-4 h-4" />
                  {t('CV İndir', 'Resume')}
                </a>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-5 mt-9 pt-7 border-t border-rule text-sm text-ink-secondary">
              {config.contact_github && (
                <a
                  href={config.contact_github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:text-accent transition-colors"
                >
                  <Github className="w-4 h-4" />
                  GitHub
                </a>
              )}
              {config.contact_linkedin && (
                <a
                  href={config.contact_linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:text-cyan-500 transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                  LinkedIn
                </a>
              )}
              {config.contact_email && (
                <a
                  href={`mailto:${config.contact_email}`}
                  className="inline-flex items-center gap-2 hover:text-accent transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  {config.contact_email}
                </a>
              )}
            </div>
          </div>

          {/* Right: Portrait / CICA plate with crisp neon rim glow */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[340px]">
              <div
                aria-hidden="true"
                className="absolute -inset-2 rounded-[28px] bg-gradient-to-tr from-orange-500/40 via-amber-400/20 to-cyan-400/40 blur-xl opacity-70 dark:opacity-85"
              />
              <div className="relative rounded-2xl p-[1.5px] bg-gradient-to-tr from-orange-500 via-amber-400/60 to-cyan-400">
                <div className="relative rounded-[15px] overflow-hidden bg-card aspect-square">
                  {config.about_image ? (
                    <Image
                      src={config.about_image}
                      alt={fullName}
                      fill
                      priority
                      sizes="(max-width: 1024px) 340px, 340px"
                      unoptimized={!isOptimizableImageUrl(config.about_image)}
                      className="object-cover object-center"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-elevated/60">
                      <img
                        src="/brand-logo.png"
                        alt="CICA"
                        className="w-40 h-auto object-contain drop-shadow-[0_0_24px_rgba(255,123,28,0.45)]"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
