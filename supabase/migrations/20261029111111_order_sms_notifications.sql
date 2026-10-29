create table public.store_sms_notifications (
 event_key text primary key,
 order_id uuid not null references public.store_orders(id),
 environment text not null check (environment in ('sandbox','live')),
 status text not null check (status in ('sending','accepted','failed')),
 provider_message_id text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.store_sms_notifications enable row level security;
revoke all on public.store_sms_notifications from public, anon, authenticated;
grant select, insert, update on public.store_sms_notifications to service_role;
create index store_sms_order_idx on public.store_sms_notifications(order_id);
