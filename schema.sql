create table if not exists public.service_projects (
  id uuid primary key,
  service text not null check (service in (
    'Interior Design',
    'Construction Management',
    'Renovation & Fit-Out',
    'Architectural Planning',
    '3D Modelling',
    'Landscape & Decor'
  )),
  title text not null,
  short_description text not null,
  description text not null,
  location text not null default '',
  year text not null default '',
  client_type text not null default '',
  images text[] not null default '{}',
  video text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists service_projects_service_created_at_idx
  on public.service_projects (service, created_at desc);

alter table public.service_projects enable row level security;
revoke all on table public.service_projects from anon, authenticated;
grant all on table public.service_projects to service_role;

create table if not exists public.portfolio_projects (
  id uuid primary key,
  title text not null,
  category text not null check (category in ('Interiors', 'Commercial', 'Renovation')),
  short_description text not null,
  description text not null,
  location text not null default '',
  year text not null default '',
  images text[] not null default '{}',
  video text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists portfolio_projects_category_created_at_idx
  on public.portfolio_projects (category, created_at desc);

alter table public.portfolio_projects enable row level security;
revoke all on table public.portfolio_projects from anon, authenticated;
grant all on table public.portfolio_projects to service_role;

create table if not exists public.users (
  id uuid primary key,
  full_name text not null,
  email text not null unique,
  password_hash text not null,
  role text not null default 'user' check (role = 'user'),
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;
revoke all on table public.users from anon, authenticated;
grant all on table public.users to service_role;

create table if not exists public.craft_together_submissions (
  id uuid primary key,
  user_id uuid references public.users(id) on delete set null,
  user_name text not null,
  user_email text not null,
  image_url text not null,
  storage_path text not null,
  content_type text not null check (content_type in ('image/jpeg', 'image/png', 'image/webp')),
  image_title text not null,
  image_description text not null,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected', 'Published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

alter table public.craft_together_submissions
  add column if not exists user_id uuid references public.users(id) on delete set null;

create index if not exists craft_together_submissions_status_created_at_idx
  on public.craft_together_submissions (status, created_at desc);
create index if not exists craft_together_submissions_user_created_at_idx
  on public.craft_together_submissions (user_id, created_at desc);

alter table public.craft_together_submissions enable row level security;
revoke all on table public.craft_together_submissions from anon, authenticated;
grant all on table public.craft_together_submissions to service_role;

create table if not exists public.contact_submissions (
  id uuid primary key,
  name text not null,
  email text not null,
  phone text not null,
  message text not null,
  send_channel text not null check (send_channel in ('whatsapp', 'email')),
  created_at timestamptz not null default now()
);

create index if not exists contact_submissions_created_at_idx
  on public.contact_submissions (created_at desc);

alter table public.contact_submissions enable row level security;
revoke all on table public.contact_submissions from anon, authenticated;
grant all on table public.contact_submissions to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-media',
  'project-media',
  true,
  104857600,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'craft-submissions',
  'craft-submissions',
  false,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;