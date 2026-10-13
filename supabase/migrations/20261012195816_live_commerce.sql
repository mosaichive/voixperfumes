-- The application server is the only writer. No customer data is exposed to browser roles.
create table public.store_settings (
 id boolean primary key default true check(id),
 value jsonb not null default '{"name":"VOIX","email":"shop@voixperfumes.com","currency":"GHS","announcement":"Handcrafted in Accra, Ghana","shippingFee":null,"phone":"+233544909011"}',
 version integer not null default 1, updated_at timestamptz not null default now()
);
insert into public.store_settings(id) values(true);
create table public.store_entries (
 id uuid primary key default gen_random_uuid(),
 section text not null check(section in ('reviews','marketing','subscribers','messages','discounts','content','blog','pages')),
 name text not null, detail text not null default '', status text not null default 'Draft',
 data jsonb not null default '{}', version integer not null default 1,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index store_entries_section on public.store_entries(section,status,created_at desc);
create unique index store_entry_slug on public.store_entries(section,(data->>'slug')) where section in ('pages','blog');
create unique index store_discount_code on public.store_entries(upper(name)) where section='discounts';
create unique index store_subscriber_email on public.store_entries(lower(name)) where section='subscribers';
create table public.store_orders (
 id uuid primary key default gen_random_uuid(), reference text not null unique,
 request_key uuid not null unique, request_hash text not null,
 customer text not null, email text not null, address jsonb not null,
 mode text not null check(mode in ('ship','pickup')), note text not null default '',
 items jsonb not null, subtotal numeric(12,2) not null, discount numeric(12,2) not null default 0,
 coupon text not null default '', shipping numeric(12,2), total numeric(12,2) not null,
 status text not null default 'Pending' check(status in ('Pending','Processing','Shipped','Completed','Cancelled')),
 payment_status text not null default 'Unpaid' check(payment_status in ('Unpaid','Paid','Refunded')),
 stock_reserved boolean not null default false, version integer not null default 1,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index store_orders_date on public.store_orders(created_at desc);
create index store_orders_email on public.store_orders(lower(email));
create table public.store_activity (
 id bigint generated always as identity primary key, event text not null, created_at timestamptz not null default now()
);
create table public.store_rate_limits (key text primary key, bucket bigint not null, hits integer not null);
create table public.store_visits (day date not null, country text not null, visits bigint not null default 0, primary key(day,country));
-- Service-only functions also use invoker security; execution is explicitly revoked from PUBLIC below.
create function public.store_audit() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 insert into public.store_activity(event) values (
  case tg_table_name when 'store_orders' then 'Order ' || (to_jsonb(new)->>'reference') || ': ' || (to_jsonb(new)->>'status') || ' / ' || (to_jsonb(new)->>'payment_status')
   when 'store_settings' then 'Store settings updated'
   else initcap(to_jsonb(new)->>'section') || ' record ' || lower(tg_op) || ': ' || (to_jsonb(new)->>'id') end);
 return new;
end; $$;
create trigger store_order_audit after insert or update on public.store_orders for each row execute function public.store_audit();
create trigger store_entry_audit after insert or update on public.store_entries for each row execute function public.store_audit();
create trigger store_settings_audit after update on public.store_settings for each row execute function public.store_audit();
create function public.store_rate_limit(p_key text, p_limit integer, p_seconds integer) returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer; b bigint:=floor(extract(epoch from now())/p_seconds);
begin
 insert into public.store_rate_limits(key,bucket,hits) values(p_key,b,1) on conflict(key) do update set bucket=b,hits=case when store_rate_limits.bucket=b then store_rate_limits.hits+1 else 1 end returning hits into n;
 return n<=p_limit;
end; $$;
create function public.store_visit(p_country text) returns void language sql security invoker set search_path='' as $$
 insert into public.store_visits(day,country,visits) values(current_date,p_country,1) on conflict(day,country) do update set visits=store_visits.visits+1;
$$;
create function public.store_create_order(p jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare o public.store_orders; product public.products; variant public.product_variants; item jsonb; lines jsonb:='[]'; qty integer; price numeric; subtotal numeric:=0; fee numeric; amount numeric; reduction numeric:=0; offer public.store_entries; code text:=upper(trim(coalesce(p->>'coupon',''))); settings jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended(p->>'request_key',0));
 select * into o from public.store_orders where request_key=(p->>'request_key')::uuid;
 if found then
  if o.request_hash<>p->>'request_hash' then raise exception 'This checkout was already submitted. Refresh to start another order.'; end if;
  return jsonb_build_object('reference',o.reference,'total',o.total,'shipping',o.shipping);
 end if;
 select value into settings from public.store_settings where id=true;
 fee:=case when p->>'mode'='pickup' then 0 when p->'address'->>'country'='Ghana' then (settings->>'shippingFee')::numeric else null end;
 if jsonb_array_length(p->'items') not between 1 and 50 then raise exception 'Your bag is empty or too large.'; end if;
 if exists(select 1 from jsonb_array_elements(p->'items') i group by i->>'product_id',i->>'variant_id' having count(*)>1) then raise exception 'Duplicate cart item.'; end if;
 for item in select * from jsonb_array_elements(p->'items') order by value->>'product_id' loop
  qty:=(item->>'quantity')::integer;
  if qty not between 1 and 100 then raise exception 'Invalid quantity.'; end if;
  select * into product from public.products where id=(item->>'product_id')::uuid and active and archived_at is null for share;
  if not found then raise exception 'A product is no longer available.'; end if;
  variant:=null;
  if product.has_sizes then
   select * into variant from public.product_variants where id=(item->>'variant_id')::uuid and product_id=product.id and active and archived_at is null for share;
   if not found or variant.stock<qty then raise exception 'A selected size is unavailable.'; end if;
   price:=variant.price;
  else
   if item->>'variant_id' is not null or product.stock<qty then raise exception 'A product is unavailable in this quantity.'; end if;
   price:=product.price;
  end if;
  subtotal:=subtotal+price*qty;
  lines:=lines || jsonb_build_array(jsonb_build_object('product_id',product.id,'variant_id',variant.id,'name',product.name,'category',product.category,'size_label',coalesce(variant.size_label,''),'sku',coalesce(variant.sku,product.sku),'quantity',qty,'unit_price',price,'primary_image',product.primary_image_url));
 end loop;
 if code<>'' then
  select * into offer from public.store_entries where section='discounts' and upper(name)=code and status='Active';
  if not found or (nullif(offer.data->>'expires','') is not null and (offer.data->>'expires')::date<current_date) or subtotal<coalesce((offer.data->>'minimum')::numeric,0) then raise exception 'Coupon is not valid for this order.'; end if;
  reduction:=least(subtotal,round(case when offer.data->>'type'='percent' then subtotal*(offer.data->>'value')::numeric/100 else (offer.data->>'value')::numeric end,2));
 end if;
 amount:=subtotal-reduction+coalesce(fee,0);
 if amount<>(p->>'expected_total')::numeric then raise exception 'Prices or delivery charges changed. Refresh your checkout before submitting.'; end if;
 insert into public.store_orders(reference,request_key,request_hash,customer,email,address,mode,note,items,subtotal,discount,coupon,shipping,total)
 values('VX'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,16)),(p->>'request_key')::uuid,p->>'request_hash',p->>'customer',lower(p->>'email'),p->'address',p->>'mode',p->>'note',lines,subtotal,reduction,code,fee,amount) returning * into o;
 return jsonb_build_object('reference',o.reference,'total',o.total,'shipping',o.shipping);
end; $$;
create function public.store_update_order(p_id uuid,p_version integer,p_status text,p_payment text,p_shipping numeric default null) returns void language plpgsql security invoker set search_path='' as $$
declare o public.store_orders; item jsonb; delta integer;
begin
 select * into o from public.store_orders where id=p_id for update;
 if not found or o.version<>p_version then raise exception 'Order changed. Refresh and try again.'; end if;
 if p_status not in ('Pending','Processing','Shipped','Completed','Cancelled') or p_payment not in ('Unpaid','Paid','Refunded') then raise exception 'Invalid status.'; end if;
 if p_status='Cancelled' and p_payment='Paid' then raise exception 'Record the refund before cancelling a paid order.'; end if;
 if p_shipping is not null then
  if p_shipping<0 or p_shipping>10000 or (o.mode='pickup' and p_shipping<>0) or o.payment_status<>'Unpaid' then raise exception 'Invalid shipping change.'; end if;
  o.shipping:=p_shipping;
 end if;
 if p_payment='Paid' and o.shipping is null then raise exception 'Set a shipping quote before recording payment.'; end if;
 if p_status in ('Shipped','Completed') and p_payment<>'Paid' then raise exception 'Record payment before shipping or completing an order.'; end if;
 if not o.stock_reserved and p_status in ('Processing','Shipped','Completed') then delta:=-1;
 elsif o.stock_reserved and p_status in ('Cancelled','Pending') then delta:=1;
 else delta:=0; end if;
 if delta<>0 then
  for item in select * from jsonb_array_elements(o.items) order by value->>'product_id',value->>'variant_id' loop
   if item->>'variant_id' is not null then
    update public.product_variants set stock=stock+delta*(item->>'quantity')::integer,updated_at=now() where id=(item->>'variant_id')::uuid and (delta=1 or (active and archived_at is null and stock>=(item->>'quantity')::integer));
   else
    update public.products set stock=stock+delta*(item->>'quantity')::integer where id=(item->>'product_id')::uuid and (delta=1 or (active and archived_at is null and stock>=(item->>'quantity')::integer));
   end if;
   if not found then raise exception 'Insufficient inventory. No changes were saved.'; end if;
  end loop;
 end if;
 update public.store_orders set status=p_status,payment_status=p_payment,shipping=o.shipping,total=o.subtotal-o.discount+coalesce(o.shipping,0),stock_reserved=case when delta=-1 then true when delta=1 then false else stock_reserved end,version=version+1,updated_at=now() where id=p_id;
end; $$;
-- No anonymous or authenticated access, even when new tables are automatically exposed.
do $$ declare t text; f record; begin
 foreach t in array array['store_settings','store_entries','store_orders','store_activity','store_rate_limits','store_visits'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 end loop;
 for f in select oid::regprocedure as sig from pg_proc where pronamespace='public'::regnamespace and proname in ('store_audit','store_rate_limit','store_visit','store_create_order','store_update_order') loop
 execute format('revoke all on function %s from public,anon,authenticated',f.sig);
 execute format('grant execute on function %s to service_role',f.sig);
 end loop;
end $$;
grant usage,select on sequence public.store_activity_id_seq to service_role;
-- Verified payment receipts are idempotent and cannot be reassigned to another order.
create table public.store_payments (transaction_id text primary key, order_id uuid not null references public.store_orders(id), amount numeric(12,2) not null, created_at timestamptz not null default now());
alter table public.store_payments enable row level security;
revoke all on public.store_payments from public,anon,authenticated;
grant all on public.store_payments to service_role;
create index store_payments_order on public.store_payments(order_id);
create function public.store_confirm_payment(p_reference text,p_transaction text,p_amount numeric) returns void language plpgsql security invoker set search_path='' as $$
declare o public.store_orders; receipt public.store_payments;
begin
 select * into o from public.store_orders where reference=p_reference for update;
 if not found or o.shipping is null or o.total<>p_amount then raise exception 'Payment does not match order.'; end if;
 select * into receipt from public.store_payments where transaction_id=p_transaction;
 if found then if receipt.order_id<>o.id then raise exception 'Payment belongs to another order.'; end if; return; end if;
 insert into public.store_payments(transaction_id,order_id,amount) values(p_transaction,o.id,p_amount);
 -- A late payment is kept for manual review rather than silently fulfilling a cancelled order.
 if o.status='Cancelled' or o.payment_status='Refunded' then
  insert into public.store_activity(event) values('Payment received after cancellation/refund: '||o.reference||' — review in Flutterwave');
  return;
 end if;
 update public.store_orders set payment_status='Paid',version=version+1,updated_at=now() where id=o.id;
 -- Stock was reserved when the payment link was created. Never decrement twice.
 if o.stock_reserved and o.status='Pending' then update public.store_orders set status='Processing',version=version+1 where id=o.id; end if;
end; $$;
revoke all on function public.store_confirm_payment(text,text,numeric) from public,anon,authenticated;
grant execute on function public.store_confirm_payment(text,text,numeric) to service_role;
