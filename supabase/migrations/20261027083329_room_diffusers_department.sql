-- Add the room-diffuser department without rewriting historical cosmetics records.
alter table public.products drop constraint products_product_type_check;
alter table public.products add constraint products_product_type_check check(product_type in ('fragrance','cosmetics','body_care','beauty_set','room_diffuser','diffuser_set'));
alter table public.products drop constraint products_category_check;
alter table public.products add constraint products_category_check check(category in ('Men','Women','Unisex','Limited Editions','Collections','Body Care','Face','Lips','Eyes','Skincare','Beauty Sets','Reed Diffusers','Refills','Diffuser Sets'));
alter table public.products drop constraint products_tags_check;
alter table public.products add constraint products_tags_check check(tags <@ array['Men','Women','Unisex','Limited Editions','Collections','Body Care','New','Face','Lips','Eyes','Skincare','Beauty Sets','Reed Diffusers','Refills','Diffuser Sets']::text[]);
-- cosmetic_details is the backward-compatible JSON attribute container, now also
-- storing scent_family, scent_notes, room, diffusion_duration, materials, how_to_use,
-- safety and volume_or_weight. No customer or order records are changed.
create or replace function public.save_product_detail(payload jsonb, expected_updated_at timestamptz default null)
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
 p.product_type:=coalesce(p.product_type,existing.product_type,'fragrance');
 p.subcategory:=coalesce(p.subcategory,existing.subcategory,''); p.collection:=coalesce(p.collection,existing.collection,'');
 p.brand:=coalesce(p.brand,existing.brand,'VOIX'); p.featured:=coalesce(p.featured,existing.featured,false);
 p.new_arrival:=coalesce(p.new_arrival,existing.new_arrival,false); p.cosmetic_details:=coalesce(p.cosmetic_details,existing.cosmetic_details,'{}');
 if (p.product_type in ('cosmetics','beauty_set')) <> (p.category in ('Face','Lips','Eyes','Skincare','Beauty Sets')) then raise exception 'Product type and category must match.'; end if;
 if (p.product_type in ('room_diffuser','diffuser_set')) <> (p.category in ('Reed Diffusers','Refills','Diffuser Sets')) then raise exception 'Diffuser type and category must match.'; end if;
 if exists(select 1 from jsonb_array_elements(payload->'variants') v where nullif(v->>'image_id','') is not null and not exists(select 1 from jsonb_array_elements(payload->'images') i where i->>'id'=v->>'image_id')) then raise exception 'Variant image must belong to this product.'; end if;
 if exists(select 1 from jsonb_array_elements(payload->'variants') v where (v->>'active')::boolean group by lower(coalesce(v->>'shade_name','')),lower(v->>'size_label') having count(*)>1) then raise exception 'Duplicate variant combination.'; end if;
 select i->>'image_url' into p.primary_image_url from jsonb_array_elements(payload->'images') i where (i->>'is_primary')::boolean;
 select i->>'image_url' into p.hover_image_url from jsonb_array_elements(payload->'images') i where (i->>'is_hover')::boolean;
 if p.has_sizes then
  if not exists(select 1 from jsonb_array_elements(payload->'variants') v where (v->>'active')::boolean) then raise exception 'At least one active size is required.'; end if;
  select min((v->>'price')::numeric),max((v->>'price')::numeric),sum((v->>'stock')::integer)
   into p.price,p.max_price,p.stock from jsonb_array_elements(payload->'variants') v where (v->>'active')::boolean;
  if p.max_price=p.price then p.max_price:=null; end if;
 end if;
 insert into public.products(id,name,slug,category,tags,price,max_price,stock,active,primary_image_url,hover_image_url,badge,rating,reviews,sort_order,fragrance_type,short_tagline,description,sku,care_instructions,has_sizes,show_notes,top_notes,heart_notes,base_notes,product_type,subcategory,collection,brand,featured,new_arrival,cosmetic_details) values(p.id,p.name,p.slug,p.category,p.tags,p.price,p.max_price,p.stock,p.active,p.primary_image_url,p.hover_image_url,p.badge,p.rating,p.reviews,p.sort_order,p.fragrance_type,p.short_tagline,p.description,p.sku,p.care_instructions,p.has_sizes,p.show_notes,p.top_notes,p.heart_notes,p.base_notes,p.product_type,p.subcategory,p.collection,p.brand,p.featured,p.new_arrival,p.cosmetic_details)
 on conflict(id) do update set name=excluded.name,slug=excluded.slug,category=excluded.category,tags=excluded.tags,price=excluded.price,max_price=excluded.max_price,stock=excluded.stock,active=excluded.active,primary_image_url=excluded.primary_image_url,hover_image_url=excluded.hover_image_url,badge=excluded.badge,rating=excluded.rating,reviews=excluded.reviews,sort_order=excluded.sort_order,fragrance_type=excluded.fragrance_type,short_tagline=excluded.short_tagline,description=excluded.description,sku=excluded.sku,care_instructions=excluded.care_instructions,has_sizes=excluded.has_sizes,show_notes=excluded.show_notes,top_notes=excluded.top_notes,heart_notes=excluded.heart_notes,base_notes=excluded.base_notes,product_type=excluded.product_type,subcategory=excluded.subcategory,collection=excluded.collection,brand=excluded.brand,featured=excluded.featured,new_arrival=excluded.new_arrival,cosmetic_details=excluded.cosmetic_details;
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
  insert into public.product_variants(id,product_id,size_label,price,stock,sku,badge,active,sort_order,shade_name,shade_hex,shade_family,undertone,image_id)
   values((item->>'id')::uuid,pid,item->>'size_label',(item->>'price')::numeric,(item->>'stock')::integer,item->>'sku',item->>'badge',(item->>'active')::boolean,(item->>'sort_order')::integer,coalesce(item->>'shade_name',''),coalesce(item->>'shade_hex',''),coalesce(item->>'shade_family',''),coalesce(item->>'undertone',''),nullif(item->>'image_id','')::uuid)
   on conflict(id) do update set size_label=excluded.size_label,price=excluded.price,stock=excluded.stock,sku=excluded.sku,badge=excluded.badge,active=excluded.active,sort_order=excluded.sort_order,shade_name=excluded.shade_name,shade_hex=excluded.shade_hex,shade_family=excluded.shade_family,undertone=excluded.undertone,image_id=excluded.image_id,archived_at=null,updated_at=now();
 end loop;
 return pid;
end; $$;
revoke all on function public.save_product_detail(jsonb,timestamptz) from public,anon,authenticated;
grant execute on function public.save_product_detail(jsonb,timestamptz) to service_role;

