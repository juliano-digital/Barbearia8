create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'editor' check (role in ('owner', 'editor')),
  created_at timestamptz not null default now()
);

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
      and role in ('owner', 'editor')
  );
$$;

create or replace function public.is_site_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
      and role = 'owner'
  );
$$;

revoke all on function public.is_site_admin() from public;
grant execute on function public.is_site_admin() to authenticated;
revoke all on function public.is_site_owner() from public;
grant execute on function public.is_site_owner() to authenticated;

create table if not exists public.site_settings (
  id text primary key default 'global' check (id = 'global'),
  business_name text not null default 'Fio Bruto Barbearia',
  logo_url text,
  primary_color text not null default '#00e6a0'
    check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  secondary_color text not null default '#b8f52a'
    check (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  background_color text not null default '#080a09'
    check (background_color ~ '^#[0-9A-Fa-f]{6}$'),
  text_color text not null default '#f2f4f1'
    check (text_color ~ '^#[0-9A-Fa-f]{6}$'),
  heading_font text not null default 'Oswald'
    check (heading_font in ('Oswald', 'Manrope', 'Inter', 'Arial')),
  body_font text not null default 'Manrope'
    check (body_font in ('Oswald', 'Manrope', 'Inter', 'Arial')),
  contact_email text,
  contact_phone text,
  whatsapp_number text,
  address text,
  instagram_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  title text not null,
  seo_description text not null default '',
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.page_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  section_key text not null,
  component_type text not null check (
    component_type in ('hero', 'text', 'service_grid', 'faq', 'testimonials', 'cta')
  ),
  content jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  updated_at timestamptz not null default now(),
  unique(page_id, section_key)
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  short_description text not null default '',
  body text not null default '',
  image_url text,
  price numeric(10, 2) check (price is null or price >= 0),
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  category text not null default 'Geral',
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  quote text not null,
  rating integer not null default 5 check (rating between 1 and 5),
  image_url text,
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 100),
  email text check (email is null or length(trim(email)) between 5 and 254),
  phone text check (phone is null or length(trim(phone)) <= 40),
  service text check (service is null or length(trim(service)) <= 120),
  message text check (message is null or length(trim(message)) between 5 and 4000),
  status text not null default 'new'
    check (status in ('new', 'read', 'in_progress', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null
    check (event_type in ('page_view', 'service_view', 'cta_click', 'contact_submit')),
  page_path text not null check (length(page_path) between 1 and 300),
  component_key text check (component_key is null or length(component_key) <= 80),
  visitor_id uuid not null,
  created_at timestamptz not null default now()
);

create index if not exists pages_published_order_idx
  on public.pages (is_published, sort_order);
create index if not exists page_sections_page_order_idx
  on public.page_sections (page_id, is_visible, sort_order);
create index if not exists services_published_order_idx
  on public.services (is_published, sort_order);
create index if not exists faqs_published_order_idx
  on public.faqs (is_published, sort_order);
create index if not exists testimonials_published_order_idx
  on public.testimonials (is_published, sort_order);
create index if not exists contact_messages_status_created_idx
  on public.contact_messages (status, created_at desc);
create index if not exists analytics_events_created_type_idx
  on public.analytics_events (created_at desc, event_type);
create index if not exists analytics_events_visitor_idx
  on public.analytics_events (visitor_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'site_settings', 'pages', 'page_sections', 'services', 'faqs', 'testimonials'
  ]
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format(
      'create trigger set_updated_at before update on public.%I '
      'for each row execute function public.set_updated_at()',
      table_name
    );
  end loop;
end;
$$;

alter table public.admin_users enable row level security;
alter table public.site_settings enable row level security;
alter table public.pages enable row level security;
alter table public.page_sections enable row level security;
alter table public.services enable row level security;
alter table public.faqs enable row level security;
alter table public.testimonials enable row level security;
alter table public.contact_messages enable row level security;
alter table public.analytics_events enable row level security;

create policy "admins read their own role"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_site_admin()));
create policy "owners manage admin roles"
  on public.admin_users for all to authenticated
  using ((select public.is_site_owner()))
  with check ((select public.is_site_owner()));

create policy "public reads site settings"
  on public.site_settings for select to anon, authenticated using (true);
create policy "admins manage site settings"
  on public.site_settings for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "public reads published pages"
  on public.pages for select to anon, authenticated using (is_published);
create policy "admins manage pages"
  on public.pages for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "public reads visible published sections"
  on public.page_sections for select to anon, authenticated
  using (
    is_visible and exists (
      select 1 from public.pages
      where pages.id = page_sections.page_id and pages.is_published
    )
  );
create policy "admins manage page sections"
  on public.page_sections for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "public reads published services"
  on public.services for select to anon, authenticated using (is_published);
create policy "admins manage services"
  on public.services for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "public reads published faqs"
  on public.faqs for select to anon, authenticated using (is_published);
create policy "admins manage faqs"
  on public.faqs for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "public reads published testimonials"
  on public.testimonials for select to anon, authenticated using (is_published);
create policy "admins manage testimonials"
  on public.testimonials for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "visitors submit contact messages"
  on public.contact_messages for insert to anon, authenticated
  with check (
    status = 'new'
    and length(trim(name)) between 2 and 100
    and (email is null or length(trim(email)) between 5 and 254)
    and phone is not null
    and length(trim(phone)) between 8 and 40
    and (service is null or length(trim(service)) <= 120)
    and (message is null or length(trim(message)) between 5 and 4000)
  );
create policy "admins manage contact messages"
  on public.contact_messages for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

create policy "visitors register anonymous analytics"
  on public.analytics_events for insert to anon, authenticated
  with check (
    event_type in ('page_view', 'service_view', 'cta_click', 'contact_submit')
    and length(page_path) between 1 and 300
    and (component_key is null or length(component_key) <= 80)
  );
create policy "admins read analytics"
  on public.analytics_events for select to authenticated
  using ((select public.is_site_admin()));

grant select on public.site_settings, public.pages, public.page_sections,
  public.services, public.faqs, public.testimonials to anon, authenticated;
grant insert on public.contact_messages, public.analytics_events to anon, authenticated;
grant select, insert, update, delete on public.admin_users, public.site_settings,
  public.pages, public.page_sections, public.services, public.faqs,
  public.testimonials, public.contact_messages, public.analytics_events
  to authenticated;

create or replace function public.get_admin_analytics_summary(
  p_start_date timestamptz,
  p_end_date timestamptz
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  if not (select public.is_site_admin()) then
    raise exception 'Acesso administrativo necessário';
  end if;

  select jsonb_build_object(
    'page_views',
    (select count(*) from public.analytics_events
      where event_type = 'page_view'
        and created_at >= p_start_date and created_at < p_end_date),
    'unique_visitors',
    (select count(distinct visitor_id) from public.analytics_events
      where event_type = 'page_view'
        and created_at >= p_start_date and created_at < p_end_date),
    'total_events',
    (select count(*) from public.analytics_events
      where created_at >= p_start_date and created_at < p_end_date),
    'contact_submissions',
    (select count(*) from public.analytics_events
      where event_type = 'contact_submit'
        and created_at >= p_start_date and created_at < p_end_date),
    'top_pages',
    coalesce((
      select jsonb_agg(jsonb_build_object('page_path', page_path, 'views', views))
      from (
        select page_path, count(*) as views
        from public.analytics_events
        where event_type = 'page_view'
          and created_at >= p_start_date and created_at < p_end_date
        group by page_path order by views desc limit 8
      ) as page_totals
    ), '[]'::jsonb),
    'top_services',
    coalesce((
      select jsonb_agg(jsonb_build_object('service', component_key, 'views', views))
      from (
        select component_key, count(*) as views
        from public.analytics_events
        where event_type = 'service_view'
          and created_at >= p_start_date and created_at < p_end_date
        group by component_key order by views desc limit 8
      ) as service_totals
    ), '[]'::jsonb),
    'daily_views',
    coalesce((
      select jsonb_agg(jsonb_build_object('day', day, 'views', views) order by day)
      from (
        select to_char(date_trunc('day', created_at), 'YYYY-MM-DD') as day, count(*) as views
        from public.analytics_events
        where event_type = 'page_view'
          and created_at >= p_start_date and created_at < p_end_date
        group by date_trunc('day', created_at)
      ) as daily_totals
    ), '[]'::jsonb)
  )
  into result;

  return result;
end;
$$;

revoke all on function public.get_admin_analytics_summary(timestamptz, timestamptz)
  from public, anon;
grant execute on function public.get_admin_analytics_summary(timestamptz, timestamptz)
  to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "public reads site media"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'site-media');
create policy "admins upload site media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and (select public.is_site_admin()));
create policy "admins update site media"
  on storage.objects for update to authenticated
  using (bucket_id = 'site-media' and (select public.is_site_admin()))
  with check (bucket_id = 'site-media' and (select public.is_site_admin()));
create policy "admins delete site media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'site-media' and (select public.is_site_admin()));
