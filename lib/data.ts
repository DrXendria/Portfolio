import { supabasePublic } from '@/lib/supabase-public'
import { sanitizeInlineHtml, sanitizeRichHtml } from '@/lib/sanitize'
import type {
  BlogPost,
  Project,
  Publication,
  SiteConfig,
  Skill,
  SkillCategory,
  SpokenLanguage,
  TimelineItem,
} from '@/lib/supabase'

function sanitizeConfig(config: SiteConfig): SiteConfig {
  const { page_views: _privateViews, ...rest } = config as SiteConfig & { page_views?: string }
  return {
    ...rest,
    hero_desc: sanitizeInlineHtml(rest.hero_desc),
    hero_desc_en: sanitizeInlineHtml(rest.hero_desc_en),
    about_text: sanitizeRichHtml(rest.about_text),
    about_text_en: sanitizeRichHtml(rest.about_text_en),
  }
}

export async function getSiteConfig(): Promise<SiteConfig> {
  const sb = supabasePublic
  const { data } = await sb.from('site_config').select('key, value')
  const raw = Object.fromEntries((data || []).map((r: any) => [r.key, r.value ?? '']))
  return sanitizeConfig(raw)
}

export async function getHomeData() {
  const sb = supabasePublic
  const [
    projectsRes,
    postsOrderedRes,
    categoriesRes,
    skillsRes,
    configRes,
    certsRes,
    langsRes,
    pubsRes,
  ] = await Promise.all([
    sb.from('projects').select('*').eq('featured', true).order('order_index'),
    sb
      .from('blog_posts')
      .select('*')
      .eq('published', true)
      .eq('featured', true)
      .order('order_index', { ascending: true })
      .order('published_at', { ascending: false }),
    sb.from('skill_categories').select('*').eq('featured', true).order('order_index'),
    sb.from('skills').select('*').eq('featured', true).order('order_index'),
    sb.from('site_config').select('key, value'),
    sb
      .from('timeline_items')
      .select('*')
      .in('type', ['certificate', 'award'])
      .order('order_index'),
    sb.from('languages').select('*').order('order_index'),
    sb.from('publications').select('*').eq('featured', true).order('order_index'),
  ])

  let postsData = postsOrderedRes.data
  if (postsOrderedRes.error) {
    const fallback = await sb
      .from('blog_posts')
      .select('*')
      .eq('published', true)
      .eq('featured', true)
      .order('published_at', { ascending: false })
    postsData = fallback.data
  }

  const rawConfig = Object.fromEntries(
    (configRes.data || []).map((r: any) => [r.key, r.value ?? ''])
  )

  return {
    projects: (projectsRes.data || []) as Project[],
    posts: (postsData || []) as BlogPost[],
    categories: (categoriesRes.data || []) as SkillCategory[],
    skills: (skillsRes.data || []) as Skill[],
    languages: (langsRes.error ? [] : langsRes.data || []) as SpokenLanguage[],
    publications: (pubsRes.error ? [] : pubsRes.data || []) as Publication[],
    certificates: (certsRes.error ? [] : certsRes.data || []) as TimelineItem[],
    config: sanitizeConfig(rawConfig),
  }
}

export async function getAllProjects(): Promise<Project[]> {
  const sb = supabasePublic
  const { data } = await sb.from('projects').select('*').order('order_index')
  return (data || []) as Project[]
}

export async function getProjectBySlugOrId(slugOrId: string): Promise<Project | null> {
  const sb = supabasePublic
  const { data: bySlug } = await sb
    .from('projects')
    .select('*')
    .eq('slug', slugOrId)
    .maybeSingle()

  if (bySlug) return bySlug as Project

  // Fallback by UUID if slug lookup returns null
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (uuidRe.test(slugOrId)) {
    const { data: byId } = await sb
      .from('projects')
      .select('*')
      .eq('id', slugOrId)
      .maybeSingle()
    if (byId) return byId as Project
  }

  return null
}

export async function getPublishedPosts(): Promise<BlogPost[]> {
  const sb = supabasePublic
  const { data, error } = await sb
    .from('blog_posts')
    .select('*')
    .eq('published', true)
    .order('order_index', { ascending: true })
    .order('published_at', { ascending: false })

  if (error) {
    const fallback = await sb
      .from('blog_posts')
      .select('*')
      .eq('published', true)
      .order('published_at', { ascending: false })
    return (fallback.data || []) as BlogPost[]
  }

  return (data || []) as BlogPost[]
}

export async function getPublishedPostBySlug(slug: string): Promise<BlogPost | null> {
  const sb = supabasePublic
  const { data } = await sb
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .eq('published', true)
    .maybeSingle()

  if (!data) return null

  const post = data as BlogPost
  return {
    ...post,
    content: sanitizeRichHtml(post.content),
    content_en: sanitizeRichHtml(post.content_en),
  }
}

export async function getLanguages(): Promise<SpokenLanguage[]> {
  const sb = supabasePublic
  const { data, error } = await sb
    .from('languages')
    .select('*')
    .order('order_index', { ascending: true })
  if (error) return []
  return (data || []) as SpokenLanguage[]
}

export async function getAllSkillsData() {
  const sb = supabasePublic
  const [{ data: categories }, { data: skills }, langsRes, certsRes] = await Promise.all([
    sb.from('skill_categories').select('*').order('order_index'),
    sb.from('skills').select('*').order('order_index'),
    sb.from('languages').select('*').order('order_index'),
    sb
      .from('timeline_items')
      .select('*')
      .in('type', ['certificate', 'award'])
      .order('order_index'),
  ])

  return {
    categories: (categories || []) as SkillCategory[],
    skills: (skills || []) as Skill[],
    languages: (langsRes.error ? [] : langsRes.data || []) as SpokenLanguage[],
    certificates: (certsRes.error ? [] : certsRes.data || []) as TimelineItem[],
  }
}

export async function getTimelineItems(): Promise<TimelineItem[]> {
  const sb = supabasePublic
  const { data, error } = await sb
    .from('timeline_items')
    .select('*')
    .order('order_index', { ascending: true })
  if (error) return []
  return (data || []) as TimelineItem[]
}

export async function getPublications(): Promise<Publication[]> {
  const sb = supabasePublic
  const { data, error } = await sb
    .from('publications')
    .select('*')
    .order('order_index', { ascending: true })
  if (error) return []
  return (data || []) as Publication[]
}

export async function hasAnyPublications(): Promise<boolean> {
  try {
    const sb = supabasePublic
    const { data, error } = await sb.from('publications').select('id').limit(1)
    return !error && Array.isArray(data) && data.length > 0
  } catch {
    return false
  }
}
