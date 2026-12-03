import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { requireAdmin } from '@/lib/auth'
import { logAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/rate-limit'

export async function GET(req: NextRequest) {
  const { user, response } = await requireAdmin()
  if (response) return response

  const [
    projects,
    blogPosts,
    skillCategories,
    skills,
    languages,
    publications,
    timeline,
    siteConfig,
    messages,
  ] = await Promise.all([
    supabaseAdmin.from('projects').select('*').order('order_index'),
    supabaseAdmin.from('blog_posts').select('*').order('created_at', { ascending: false }),
    supabaseAdmin.from('skill_categories').select('*').order('order_index'),
    supabaseAdmin.from('skills').select('*').order('order_index'),
    supabaseAdmin.from('languages').select('*').order('order_index'),
    supabaseAdmin.from('publications').select('*').order('order_index'),
    supabaseAdmin.from('timeline_items').select('*').order('order_index'),
    supabaseAdmin.from('site_config').select('*'),
    supabaseAdmin.from('messages').select('*').order('created_at', { ascending: false }),
  ])

  await logAudit({
    action: 'backup',
    entity: 'database',
    detail: 'JSON export',
    actorEmail: user?.email,
    ip: getClientIp(req.headers),
  })

  const payload = {
    exported_at: new Date().toISOString(),
    version: 1,
    data: {
      projects: projects.data || [],
      blog_posts: blogPosts.data || [],
      skill_categories: skillCategories.data || [],
      skills: skills.data || [],
      languages: languages.data || [],
      publications: publications.data || [],
      timeline_items: timeline.data || [],
      site_config: siteConfig.data || [],
      messages: messages.data || [],
    },
  }

  const dateStamp = new Date().toISOString().slice(0, 10)
  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="portfolio-backup-${dateStamp}.json"`,
      'Cache-Control': 'no-store',
    },
  })
}
