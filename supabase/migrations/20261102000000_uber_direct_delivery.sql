-- Uber Direct delivery: extends existing orders (no duplicate order system).
alter table public.store_orders
  add column if not exists delivery_method text not null default 'standard',
  add column if not exists delivery_provider text,
  add column if not exists uber_quote_id text,
  add column if not exists uber_quote_expires timestamptz,
  add column if not exists uber_delivery_id text unique,
  add column if not exists uber_delivery_fee numeric,
  add column if not exists uber_currency text,
  add column if not exists uber_tracking_url text,
  add column if not exists uber_status text,
  add column if not exists uber_estimated_delivery timestamptz,
  add column if not exists uber_error text,
  add column if not exists uber_created_at timestamptz,
  add column if not exists uber_updated_at timestamptz;

create table if not exists public.uber_token_cache (
  id boolean primary key default true check (id),
  access_token text not null,
  expires_at timestamptz not null
);
grant all on public.uber_token_cache to service_role;
alter table public.uber_token_cache enable row level security;

create or replace function public.store_apply_uber_quote(p_reference text, p_quote_id text, p_fee numeric, p_currency text, p_expires timestamptz, p_eta timestamptz)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare o public.store_orders;
begin
  update public.store_orders set
    delivery_method = 'uber', delivery_provider = 'Uber Direct',
    uber_quote_id = p_quote_id, uber_delivery_fee = p_fee, uber_currency = p_currency,
    uber_quote_expires = p_expires, uber_estimated_delivery = p_eta,
    uber_status = 'Awaiting payment', uber_updated_at = now(),
    shipping = p_fee, total = subtotal - discount + p_fee
  where reference = p_reference and payment_status = 'Unpaid' and mode = 'ship'
  returning * into o;
  if not found then raise exception 'Order cannot take an Uber delivery fee.'; end if;
  return jsonb_build_object('reference', o.reference, 'total', o.total, 'shipping', o.shipping);
end; $$;
revoke all on function public.store_apply_uber_quote(text,text,numeric,text,timestamptz,timestamptz) from public, anon, authenticated;
grant execute on function public.store_apply_uber_quote(text,text,numeric,text,timestamptz,timestamptz) to service_role;

-- Claims an order for delivery creation so retries never create duplicate deliveries.
create or replace function public.store_claim_uber_delivery(p_reference text)
returns boolean language sql security invoker set search_path = '' as $$
  with c as (
    update public.store_orders set uber_status = 'Creating', uber_updated_at = now()
    where reference = p_reference and delivery_method = 'uber' and payment_status = 'Paid'
      and uber_delivery_id is null
      and (uber_status in ('Awaiting payment','Delivery Pending')
           or (uber_status = 'Creating' and uber_updated_at < now() - interval '2 minutes'))
    returning 1)
  select exists(select 1 from c);
$$;
revoke all on function public.store_claim_uber_delivery(text) from public, anon, authenticated;
grant execute on function public.store_claim_uber_delivery(text) to service_role;
