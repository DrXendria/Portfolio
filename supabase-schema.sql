-- Run this in Supabase SQL Editor (reference schema matching current codebase)

-- Projects
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  title_en text default '',
  description text not null default '',
  description_en text default '',
  long_description text default '',
  long_description_en text default '',
  tech_stack text[] default '{}',
  live_url text default '',
  github_url text default '',
  image_url text default '',
  gallery text[] default '{}',
  featured boolean default false,
  order_index int default 0,
  views int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Blog Posts
create table if not exists blog_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_en text default '',
  slug text not null unique,
  excerpt text default '',
  excerpt_en text default '',
  content text not null default '',
  content_en text default '',
  cover_image text default '',
  tags text[] default '{}',
  published boolean default false,
  featured boolean default false,
  order_index int default 0,
  views int default 0,
  published_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Skill Categories
create table if not exists skill_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text default '',
  icon text default '',
  featured boolean default false,
  order_index int default 0,
  created_at timestamptz default now()
);

-- Skills
create table if not exists skills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text default '',
  category_id uuid references skill_categories(id) on delete cascade,
  level int not null default 80,
  featured boolean default false,
  order_index int default 0,
  cert_name text default '',
  cert_score text default '',
  cert_url text default '',
  cert_status text default '',
  timeline_item_id uuid references timeline_items(id) on delete set null,
  created_at timestamptz default now()
);

-- Spoken Languages
create table if not exists languages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_en text default '',
  cefr text not null default 'B2',
  cert_name text default '',
  cert_score text default '',
  cert_url text default '',
  status text default '',
  timeline_item_id uuid references timeline_items(id) on delete set null,
  order_index int default 0,
  created_at timestamptz default now()
);

-- Messages
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  read boolean default false,
  created_at timestamptz default now()
);

-- Site Config
create table if not exists site_config (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value text not null default '',
  updated_at timestamptz default now()
);

-- Timeline (Education, Experience, Certificates, Awards)
create table if not exists timeline_items (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'education',
  title text not null,
  title_en text default '',
  organization text default '',
  organization_en text default '',
  period text default '',
  description text default '',
  description_en text default '',
  url text default '',
  order_index int default 0,
  created_at timestamptz default now()
);

-- Audit Logs (Admin activity trail)
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  entity text not null,
  detail text default '',
  actor_email text default '',
  ip text default '',
  created_at timestamptz default now()
);

-- Academic Publications & Papers
create table if not exists publications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_en text default '',
  authors text default '',
  venue text default '',
  year text default '',
  status text not null default 'published',
  abstract text default '',
  abstract_en text default '',
  doi text default '',
  url text default '',
  pdf_url text default '',
  tags text[] default '{}',
  featured boolean default false,
  order_index int default 0,
  created_at timestamptz default now()
);

-- RLS: public read for portfolio data; admin writes go through authenticated API routes
alter table projects enable row level security;
alter table blog_posts enable row level security;
alter table skill_categories enable row level security;
alter table skills enable row level security;
alter table messages enable row level security;
alter table site_config enable row level security;
alter table timeline_items enable row level security;
alter table languages enable row level security;
alter table publications enable row level security;
alter table audit_logs enable row level security;

create policy "Public read projects" on projects for select using (true);
create policy "Public read published posts" on blog_posts for select using (published = true);
create policy "Public read skill categories" on skill_categories for select using (true);
create policy "Public read skills" on skills for select using (true);
create policy "Public read config" on site_config for select using (true);
create policy "Public read timeline" on timeline_items for select using (true);
create policy "Public read languages" on languages for select using (true);
create policy "Public read publications" on publications for select using (true);

create table if not exists rate_limits (
  key text primary key,
  count int not null default 0,
  reset_at timestamptz not null
);

-- Strictly backend/service_role only (no public select/write policy)
alter table rate_limits enable row level security;
