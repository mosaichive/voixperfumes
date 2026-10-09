alter table public.products
 add column fragrance_type text not null default '',
 add column short_tagline text not null default '',
 add column description text not null default '',
 add column sku text not null default '',
 add column care_instructions text not null default '',
 add column has_sizes boolean not null default false,
 add column show_notes boolean not null default false,
 add column top_notes text not null default '',
 add column heart_notes text not null default '',
 add column base_notes text not null default '';
create table public.product_images (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id),
 image_url text not null, sort_order integer not null default 0,
 is_primary boolean not null default false, is_hover boolean not null default false,
 alt_text text not null default '', created_at timestamptz not null default now()
);
create unique index product_one_primary on public.product_images(product_id) where is_primary;
create unique index product_one_hover on public.product_images(product_id) where is_hover;
create index product_images_order on public.product_images(product_id,sort_order);
create table public.product_variants (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id),
 size_label text not null check(length(trim(size_label)) > 0), price numeric(12,2) not null check(price >= 0),
 stock integer not null default 0 check(stock >= 0), sku text not null default '', badge text not null default '',
 active boolean not null default true, sort_order integer not null default 0,
 archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index product_variants_order on public.product_variants(product_id,sort_order);
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
revoke all on public.product_images, public.product_variants from anon, authenticated;
grant select on public.product_images, public.product_variants to anon, authenticated;
grant all on public.product_images, public.product_variants to service_role;
create policy "Public product images" on public.product_images for select to anon, authenticated
 using(exists(select 1 from public.products p where p.id=product_id and p.active and p.archived_at is null));
create policy "Public product sizes" on public.product_variants for select to anon, authenticated
 using(active and archived_at is null and exists(select 1 from public.products p where p.id=product_id and p.active and p.archived_at is null));
insert into public.product_images(product_id,image_url,is_primary,is_hover,sort_order,alt_text)
 select id,primary_image_url,true,coalesce(hover_image_url=primary_image_url,false),0,name from public.products;
insert into public.product_images(product_id,image_url,is_hover,sort_order,alt_text)
 select id,hover_image_url,true,1,name || ' — alternate view' from public.products where hover_image_url is not null and hover_image_url<>primary_image_url;
create function public.save_product_detail(payload jsonb, expected_updated_at timestamptz default null)
 returns uuid language plpgsql security invoker set search_path='' as $$
declare p public.products; existing public.products; item jsonb; pid uuid;
begin
 pid := (payload->>'id')::uuid;
 select * into existing from public.products where id=pid for update;
 if found and (existing.archived_at is not null or expected_updated_at is distinct from existing.updated_at) then
  raise exception 'Product changed in another session. Refresh before editing.';
 end if;
 if jsonb_array_length(payload->'images') < 1 or
  (select count(*) from jsonb_array_elements(payload->'images') i where (i->>'is_primary')::boolean) <> 1 or
  (select count(*) from jsonb_array_elements(payload->'images') i where (i->>'is_hover')::boolean) > 1 then
  raise exception 'Choose one primary image and at most one hover image.';
 end if;
 p := jsonb_populate_record(null::public.products,payload);
 select i->>'image_url' into p.primary_image_url from jsonb_array_elements(payload->'images') i where (i->>'is_primary')::boolean;
 select i->>'image_url' into p.hover_image_url from jsonb_array_elements(payload->'images') i where (i->>'is_hover')::boolean;
 if p.has_sizes then
  if not exists(select 1 from jsonb_array_elements(payload->'variants') v where (v->>'active')::boolean) then raise exception 'At least one active size is required.'; end if;
  select min((v->>'price')::numeric),max((v->>'price')::numeric),sum((v->>'stock')::integer)
   into p.price,p.max_price,p.stock from jsonb_array_elements(payload->'variants') v where (v->>'active')::boolean;
  if p.max_price=p.price then p.max_price:=null; end if;
 end if;
 insert into public.products(id,name,slug,category,tags,price,max_price,stock,active,primary_image_url,hover_image_url,badge,rating,reviews,sort_order,fragrance_type,short_tagline,description,sku,care_instructions,has_sizes,show_notes,top_notes,heart_notes,base_notes) values(p.id,p.name,p.slug,p.category,p.tags,p.price,p.max_price,p.stock,p.active,p.primary_image_url,p.hover_image_url,p.badge,p.rating,p.reviews,p.sort_order,p.fragrance_type,p.short_tagline,p.description,p.sku,p.care_instructions,p.has_sizes,p.show_notes,p.top_notes,p.heart_notes,p.base_notes)
 on conflict(id) do update set name=excluded.name,slug=excluded.slug,category=excluded.category,tags=excluded.tags,price=excluded.price,max_price=excluded.max_price,stock=excluded.stock,active=excluded.active,primary_image_url=excluded.primary_image_url,hover_image_url=excluded.hover_image_url,badge=excluded.badge,rating=excluded.rating,reviews=excluded.reviews,sort_order=excluded.sort_order,fragrance_type=excluded.fragrance_type,short_tagline=excluded.short_tagline,description=excluded.description,sku=excluded.sku,care_instructions=excluded.care_instructions,has_sizes=excluded.has_sizes,show_notes=excluded.show_notes,top_notes=excluded.top_notes,heart_notes=excluded.heart_notes,base_notes=excluded.base_notes;
 -- Reassign roles atomically; unique indexes never see duplicate primary/hover roles.
 delete from public.product_images where product_id=pid;
 for item in select * from jsonb_array_elements(payload->'images') loop
  insert into public.product_images(id,product_id,image_url,sort_order,is_primary,is_hover,alt_text)
   values((item->>'id')::uuid,pid,item->>'image_url',(item->>'sort_order')::integer,(item->>'is_primary')::boolean,(item->>'is_hover')::boolean,item->>'alt_text');
 end loop;
 -- Preserve removed variant IDs for historical order references.
 update public.product_variants set active=false,archived_at=now(),updated_at=now() where product_id=pid;
 for item in select * from jsonb_array_elements(payload->'variants') loop
  if exists(select 1 from public.product_variants where id=(item->>'id')::uuid and product_id<>pid) then raise exception 'Invalid variant owner'; end if;
  insert into public.product_variants(id,product_id,size_label,price,stock,sku,badge,active,sort_order)
   values((item->>'id')::uuid,pid,item->>'size_label',(item->>'price')::numeric,(item->>'stock')::integer,item->>'sku',item->>'badge',(item->>'active')::boolean,(item->>'sort_order')::integer)
   on conflict(id) do update set size_label=excluded.size_label,price=excluded.price,stock=excluded.stock,sku=excluded.sku,badge=excluded.badge,active=excluded.active,sort_order=excluded.sort_order,archived_at=null,updated_at=now();
 end loop;
 return pid;
end; $$;
revoke all on function public.save_product_detail(jsonb,timestamptz) from public,anon,authenticated;
grant execute on function public.save_product_detail(jsonb,timestamptz) to service_role;
