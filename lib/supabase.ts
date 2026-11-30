export type Project = {
  id: string
  slug: string
  title: string
  title_en: string
  description: string
  description_en: string
  long_description: string
  long_description_en: string
  tech_stack: string[]
  live_url: string
  github_url: string
  image_url: string
  gallery?: string[]
  featured: boolean
  order_index: number
  views?: number
  created_at?: string
  updated_at?: string
}

export type BlogPost = {
  id: string
  slug: string
  title: string
  title_en: string
  excerpt: string
  excerpt_en: string
  content: string
  content_en: string
  tags: string[]
  published: boolean
  featured: boolean
  order_index?: number
  views?: number
  published_at: string | null
  cover_image: string
  created_at?: string
  updated_at?: string
}

export type SkillCategory = {
  id: string
  name: string
  name_en: string
  icon: string
  featured: boolean
  order_index: number
}

export type Skill = {
  id: string
  name: string
  name_en: string
  category_id: string
  level: number
  featured: boolean
  order_index: number
}

export type Message = {
  id: string
  name: string
  email: string
  message: string
  read: boolean
  created_at: string
}

export type TimelineType = 'education' | 'experience' | 'certificate' | 'award'

export type TimelineItem = {
  id: string
  type: TimelineType
  title: string
  title_en: string
  organization: string
  organization_en?: string
  period: string
  description: string
  description_en: string
  url: string
  order_index: number
  created_at?: string
}

export type AuditLog = {
  id: string
  action: string
  entity: string
  detail: string
  actor_email: string
  ip: string
  created_at: string
}

export type SiteConfig = Record<string, string>
