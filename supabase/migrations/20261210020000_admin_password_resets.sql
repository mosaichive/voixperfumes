create table if not exists public.admin_credentials (
  id boolean primary key default true check (id),
  email text not null unique,
  password_hash text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_password_resets (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists admin_password_resets_active_idx
  on public.admin_password_resets (email, expires_at)
  where used_at is null;

alter table public.admin_credentials enable row level security;
alter table public.admin_password_resets enable row level security;

revoke all on public.admin_credentials from anon, authenticated;
revoke all on public.admin_password_resets from anon, authenticated;
