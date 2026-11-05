alter table public.store_orders
  add column if not exists delivery_method text not null default 'standard' check (delivery_method in ('standard','pickup','uber_direct')),
  add column if not exists delivery_provider text,
  add column if not exists delivery_status text,
  add column if not exists uber_quote_id text,
  add column if not exists uber_delivery_id text,
  add column if not exists uber_delivery_fee numeric(12,2),
  add column if not exists uber_currency text,
  add column if not exists uber_tracking_url text,
  add column if not exists uber_estimated_delivery timestamptz,
  add column if not exists uber_created_at timestamptz,
  add column if not exists uber_updated_at timestamptz,
  add column if not exists delivery_error text;

create index if not exists store_orders_uber_delivery on public.store_orders(uber_delivery_id) where uber_delivery_id is not null;

create table if not exists public.store_delivery_events (
  id bigint generated always as identity primary key,
  provider text not null,
  event_key text not null,
  delivery_id text,
  status text,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique(provider, event_key)
);
alter table public.store_delivery_events enable row level security;
revoke all on public.store_delivery_events from public, anon, authenticated;
grant all on public.store_delivery_events to service_role;
