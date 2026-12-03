export type GithubRepo = {
  id: number
  name: string
  description: string | null
  html_url: string
  homepage: string | null
  language: string | null
  stargazers_count: number
  forks_count: number
  updated_at: string
  topics?: string[]
}

const GITHUB_USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/

export function extractGithubUsername(githubUrl: string | null | undefined): string | null {
  if (!githubUrl) return null
  try {
    const parsed = new URL(githubUrl.trim())
    const host = parsed.hostname.toLowerCase()
    if (host !== 'github.com' && host !== 'www.github.com') return null
    const parts = parsed.pathname.split('/').filter(Boolean)
    const user = parts[0] || ''
    return GITHUB_USERNAME_RE.test(user) ? user : null
  } catch {
    return null
  }
}

export async function getGithubRepos(
  githubUrl: string | null | undefined,
  limit = 6
): Promise<{ username: string | null; repos: GithubRepo[] }> {
  const username = extractGithubUsername(githubUrl)
  if (!username) return { username: null, repos: [] }

  try {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=18&type=owner`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'portfolio-nextjs',
        },
        next: { revalidate: 3600 },
      }
    )

    if (!res.ok) return { username, repos: [] }
    const data = await res.json()
    if (!Array.isArray(data)) return { username, repos: [] }

    const repos: GithubRepo[] = data
      .filter((r: any) => !r.fork && !r.archived)
      .slice(0, limit)
      .map((r: any) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        html_url: r.html_url,
        homepage: r.homepage,
        language: r.language,
        stargazers_count: r.stargazers_count ?? 0,
        forks_count: r.forks_count ?? 0,
        updated_at: r.pushed_at || r.updated_at,
        topics: Array.isArray(r.topics) ? r.topics : [],
      }))

    return { username, repos }
  } catch {
    return { username, repos: [] }
  }
}
