-- Vitrin paylaşımı: müşteriye gönderilen linkte cihazın yalnızca müşterinin görmesi gereken bilgileri döner.
-- Alış fiyatı, IMEI, ekleyen kişi ve diğer kayıtlar asla dönmez. Supabase > SQL Editor'de bir kez çalıştır.
create or replace function public.vitrin_cihaz(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d jsonb; pr jsonb; pics jsonb;
begin
  if p_id is null or p_id !~ '^[a-z0-9]{4,24}$' then return null; end if;
  select data->'v' into d from docs where id = 'a:devices:' || p_id and not deleted;
  if d is null or coalesce(d->>'passive', 'false') = 'true' then return null; end if;
  select coalesce(data->'v', '{}'::jsonb) into pr from docs where id = 'x:profile' and not deleted;
  select coalesce(jsonb_agg(x.data->'v' order by k.n), '[]'::jsonb) into pics
    from jsonb_array_elements_text(coalesce(d->'photos', jsonb_build_array('photo-' || p_id))) with ordinality k(key, n)
    join docs x on x.id = 'x:' || k.key and not x.deleted and x.data->>'v' like 'data:image/%'
    where k.key like 'photo-' || p_id || '%';
  return jsonb_build_object(
    'name', d->>'name', 'brand', d->>'brand', 'state', d->>'state', 'storage', d->>'storage',
    'ram', nullif(d->>'ram', ''),
    'color', d->>'color', 'note', d->>'note', 'pil', d->'pil', 'garanti', d->'garanti',
    'pasaport', coalesce((d->>'pasaport')::boolean, false),
    'musteriNot', nullif(left(d->>'musteriNot', 1000), ''),
    'sold', (d->>'soldAt') is not null,
    'price', case when (d->>'soldAt') is not null then null else d->'price' end,
    'photos', pics,
    'shop', jsonb_build_object('name', pr->>'name', 'phone', pr->>'phone', 'address', pr->>'address'));
end $$;
revoke all on function public.vitrin_cihaz(text) from public;
grant execute on function public.vitrin_cihaz(text) to anon, authenticated;

-- Link önizlemeleri için vitrin listesi (GitHub'daki otomatik iş her birkaç dakikada bir okur).
-- Yalnızca müşteriye açık bilgiler; satılmış cihazlarda fiyat ve fotoğraf yok.
create or replace function public.vitrin_liste() returns jsonb
language sql stable security definer set search_path = public as $$
  with pr as (select coalesce((select data->'v'->>'name' from docs where id = 'x:profile' and not deleted), '') as shop),
  dev as (
    select data->'v' as d, substr(id, 11) as did, data->'pos' as pos from docs
    where id like 'a:devices:%' and not deleted and coalesce(data->'v'->>'passive', 'false') <> 'true' and substr(id, 11) ~ '^[a-z0-9]{4,24}$'
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', did, 'pos', pos, 'name', d->>'name', 'brand', d->>'brand', 'state', d->>'state', 'storage', d->>'storage',
    'color', d->>'color', 'note', d->>'note', 'pil', d->'pil', 'garanti', d->'garanti',
    'sold', (d->>'soldAt') is not null,
    'price', case when (d->>'soldAt') is not null then null else d->'price' end,
    'shop', (select shop from pr),
    'photo', case when (d->>'soldAt') is not null then null else (
      select x.data->>'v' from jsonb_array_elements_text(coalesce(d->'photos', jsonb_build_array('photo-' || did))) with ordinality k(key, n)
      join docs x on x.id = 'x:' || k.key and not x.deleted and x.data->>'v' like 'data:image/%'
      where k.key like 'photo-' || did || '%' order by k.n limit 1) end
  ) order by did), '[]'::jsonb) from dev
$$;
revoke all on function public.vitrin_liste() from public;
grant execute on function public.vitrin_liste() to anon, authenticated;
