update public.store_settings
set value = value || jsonb_build_object(
  'siteLive', coalesce(value->'siteLive', 'false'::jsonb),
  'comingSoonTitle', coalesce(value->'comingSoonTitle', to_jsonb('Something beautiful is coming.')),
  'comingSoonMessage', coalesce(value->'comingSoonMessage', to_jsonb('VOIX is preparing a new expression of scent. Join us soon.')),
  'comingSoonImage', coalesce(value->'comingSoonImage', to_jsonb('/voix-diffuser-living-room.png'))
)
where id = true;
