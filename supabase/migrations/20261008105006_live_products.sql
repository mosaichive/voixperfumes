create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 160),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category text not null check (category in ('Men','Women','Unisex','Limited Editions','Collections','Body Care')),
  tags text[] not null,
  price numeric(12,2) not null check (price >= 0),
  max_price numeric(12,2) check (max_price >= price),
  stock integer not null default 0 check (stock >= 0),
  active boolean not null default false,
  primary_image_url text not null,
  hover_image_url text,
  badge text not null default '',
  rating numeric(2,1) not null default 0 check (rating between 0 and 5),
  reviews integer not null default 0 check (reviews >= 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  check (category = any(tags)),
  check (tags <@ array['Men','Women','Unisex','Limited Editions','Collections','Body Care','New']::text[])
);
alter table public.products enable row level security;
revoke all on public.products from anon, authenticated;
grant select on public.products to anon, authenticated;
grant all on public.products to service_role;
create policy "Public reads active catalog" on public.products for select to anon, authenticated using (active and archived_at is null);
create index products_public_order on public.products(sort_order, created_at) where active and archived_at is null;
create function public.touch_product() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end; $$;
revoke all on function public.touch_product() from public;
create trigger products_updated before update on public.products for each row execute function public.touch_product();
-- No public storage mutation policy: uploads are signed by authenticated server handlers.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images','product-images',true,5242880,array['image/jpeg','image/png','image/webp']);
