create table if not exists public.loja (
  id uuid primary key default gen_random_uuid(),
  image_url text not null check (length(trim(image_url)) > 0),
  title text not null check (length(trim(title)) between 1 and 120),
  description text not null check (length(trim(description)) between 1 and 2000),
  price numeric(10, 2) not null check (price >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists loja_created_at_idx
  on public.loja (created_at desc);

drop trigger if exists set_updated_at on public.loja;
create trigger set_updated_at
  before update on public.loja
  for each row execute function public.set_updated_at();

alter table public.loja enable row level security;

drop policy if exists "public reads store products" on public.loja;
create policy "public reads store products"
  on public.loja for select to anon, authenticated
  using (true);

drop policy if exists "admins manage store products" on public.loja;
create policy "admins manage store products"
  on public.loja for all to authenticated
  using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));

grant select on public.loja to anon, authenticated;
grant insert, update, delete on public.loja to authenticated;
