'use client'
import Navbar from '@/components/sections/Navbar'
import BlogSection from '@/components/sections/BlogSection'
import Footer from '@/components/sections/Footer'
import type { BlogPost } from '@/lib/supabase'

export default function BlogClient({ posts }: { posts: BlogPost[] }) {
  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <BlogSection posts={posts} enableFilter />
      </main>
      <Footer />
    </div>
  )
}
