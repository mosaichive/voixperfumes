begin;
do $$
declare source public.products; p jsonb; pid uuid:=gen_random_uuid(); iid uuid:=gen_random_uuid(); vid uuid:=gen_random_uuid(); empty_id uuid:=gen_random_uuid(); r jsonb; o public.store_orders; n integer; before_count integer; fragrance public.products;
begin
 select count(*) into before_count from public.products;
 select * into source from public.products where active and archived_at is null limit 1;
 p:=to_jsonb(source)-'created_at'-'updated_at'-'archived_at';
 p:=p || jsonb_build_object('id',pid,'slug','cosmetics-transactional-qa','name','Cosmetics QA','category','Lips','product_type','cosmetics','tags',jsonb_build_array('Lips'),'has_sizes',true,'cosmetic_details',jsonb_build_object('ingredients','QA only'),'images',jsonb_build_array(jsonb_build_object('id',iid,'image_url',source.primary_image_url,'sort_order',0,'is_primary',true,'is_hover',false,'alt_text','QA')),'variants',jsonb_build_array(jsonb_build_object('id',vid,'shade_name','Ruby Red','shade_hex','#8B2635','size_label','','price',100,'stock',10,'sku','QA-RUBY','badge','','active',true,'sort_order',0,'image_id',iid),jsonb_build_object('id',empty_id,'shade_name','Mocha','size_label','','price',120,'stock',0,'sku','QA-MOCHA','badge','','active',true,'sort_order',1)));
 perform public.save_product_detail(p,null);
 if not exists(select 1 from public.product_variants where id=vid and shade_name='Ruby Red' and image_id=iid) then raise exception 'Shade persistence failed'; end if;
 if not exists(select 1 from public.products where id=pid and stock=10 and price=100 and max_price=120) then raise exception 'Variant aggregation failed'; end if;
 select * into fragrance from public.products where active and archived_at is null and not has_sizes and stock>0 and id<>pid limit 1;
 r:=public.store_create_order(jsonb_build_object('request_key',gen_random_uuid(),'request_hash','cosmetics-qa','customer','Rollback QA','email','qa@example.invalid','address',jsonb_build_object('country','Ghana'),'mode','pickup','note','','coupon','','expected_total',100+fragrance.price,'items',jsonb_build_array(jsonb_build_object('product_id',pid,'variant_id',vid,'quantity',1),jsonb_build_object('product_id',fragrance.id,'variant_id',null,'quantity',1))));
 select * into o from public.store_orders where reference=r->>'reference';
 if not exists(select 1 from jsonb_array_elements(o.items) i where i->>'shade_name'='Ruby Red' and i->>'sku'='QA-RUBY' and i->>'primary_image'=source.primary_image_url) then raise exception 'Order shade snapshot failed'; end if;
 perform public.store_update_order(o.id,1,'Processing','Unpaid',null);
 select stock into n from public.product_variants where id=vid;
 if n<>9 then raise exception 'Shade reservation failed'; end if;
 perform public.store_update_order(o.id,2,'Cancelled','Unpaid',null);
 if (select stock from public.product_variants where id=vid)<>10 then raise exception 'Shade release failed'; end if;
 begin
 perform public.store_create_order(jsonb_build_object('request_key',gen_random_uuid(),'request_hash','cosmetics-qa-empty','customer','Rollback QA','email','qa@example.invalid','address',jsonb_build_object('country','Ghana'),'mode','pickup','note','','coupon','','expected_total',120,'items',jsonb_build_array(jsonb_build_object('product_id',pid,'variant_id',empty_id,'quantity',1))));
 raise exception 'Sold out variant accepted';
 exception when raise_exception then if sqlerrm='Sold out variant accepted' then raise; end if; end;
 -- Convert to shade + size, preserving gallery identity through replacement.
 p:=jsonb_set(p,'{variants,0,size_label}','"30ml"');p:=jsonb_set(p,'{variants,1,size_label}','"30ml"');
 perform public.save_product_detail(p,(select updated_at from public.products where id=pid));
 if not exists(select 1 from public.product_variants where id=vid and size_label='30ml' and shade_name='Ruby Red' and image_id=iid) then raise exception 'Combination edit failed'; end if;
 -- No-variant cosmetics continue using base inventory.
 p:=p || jsonb_build_object('has_sizes',false,'price',70,'max_price',null,'stock',3,'variants','[]'::jsonb);
 perform public.save_product_detail(p,(select updated_at from public.products where id=pid));
 if not exists(select 1 from public.products where id=pid and price=70 and stock=3) then raise exception 'Base stock failed'; end if;
 if has_function_privilege('anon','public.product_sales_counts()','execute') or has_table_privilege('anon','public.store_orders','select') then raise exception 'Private data exposed'; end if;
 if (select count(*) from public.products)<>before_count+1 then raise exception 'Existing catalog changed'; end if;
end $$;
rollback;
select 'PASS: cosmetics create/edit, shades, combinations, mixed orders, stock reservation/release, unavailable variant rejection and private access; all fixtures rolled back' as result;
