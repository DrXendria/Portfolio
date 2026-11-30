'use client'
import { ArrowUpRight, GitFork, Github, Star } from 'lucide-react'
import SectionHeader from '@/components/ui/SectionHeader'
import { formatDate } from '@/lib/utils'
import { useLocale } from '@/app/providers'
import type { GithubRepo } from '@/lib/github'

const LANG_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Python: '#3572a5',
  PHP: '#4f5d95',
  Go: '#00add8',
  Rust: '#dea584',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  'C#': '#178600',
  Shell: '#89e051',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Dockerfile: '#384d54',
}

type Props = {
  username: string | null
  repos: GithubRepo[]
}

export default function GithubSection({ username, repos }: Props) {
  const { locale } = useLocale()
  const t = (tr: string, en: string) => (locale === 'en' ? en : tr)

  if (!username || repos.length === 0) return null

  return (
    <section className="max-w-5xl mx-auto px-6 py-20 border-t border-rule">
      <SectionHeader
        index="Open Source"
        title={t('Son GitHub Repoları', 'Recent GitHub Activity')}
        subtitle={t(
          'GitHub hesabımdan otomatik güncellenen son açık kaynak çalışmalar.',
          'Latest public repositories synced live from GitHub.'
        )}
        tone="violet"
      />

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {repos.map((repo) => {
          const langColor = (repo.language && LANG_COLORS[repo.language]) || '#ff7b1c'
          return (
            <a
              key={repo.id}
              href={repo.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group card-elevated card-neon-cyan rounded-2xl p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Github className="w-4 h-4 text-ink-muted shrink-0" />
                    <h3 className="font-display font-bold text-base text-ink group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors truncate">
                      {repo.name}
                    </h3>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-ink-muted group-hover:text-cyan-500 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>

                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed line-clamp-2">
                  {repo.description || t('Açıklama eklenmemiş.', 'No description provided.')}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-rule text-xs font-mono text-ink-muted">
                <div className="flex items-center gap-3">
                  {repo.language && (
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: langColor }}
                      />
                      {repo.language}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-500" />
                    {repo.stargazers_count}
                  </span>
                  {repo.forks_count > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <GitFork className="w-3.5 h-3.5" />
                      {repo.forks_count}
                    </span>
                  )}
                </div>
                <span className="text-[11px]">{formatDate(repo.updated_at, locale)}</span>
              </div>
            </a>
          )
        })}
      </div>

      <div className="mt-6 flex justify-end">
        <a
          href={`https://github.com/${username}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary hover:text-accent transition-colors"
        >
          @{username} — {t('Tüm repoları GitHub üzerinde gör', 'View all repositories on GitHub')}
          <ArrowUpRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </section>
  )
}
