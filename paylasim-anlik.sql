-- Anlık vitrin paylaşımı (paylasim.sql'den sonra bir kez çalıştır).
-- Her cihaza kalıcı bir link numarası (kod) verilir: c/k/<kod>.html sayfaları önceden hazırdır,
-- WhatsApp önizleme fotoğrafı Supabase'deki vitrin-foto fonksiyonundan canlı gelir. Bekleme yok.

create table if not exists public.vitrin_kod (
  kod integer generated always as identity primary key,
  dev text not null unique check (dev ~ '^[a-z0-9]{4,24}$'),
  at timestamptz not null default now()
);
alter table public.vitrin_kod enable row level security;
revoke all on public.vitrin_kod from anon, authenticated;

-- Cihaz kaydı veritabanına ilk geldiği anda numarasını alır.
create or replace function public.vitrin_kod_ver() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.id like 'a:devices:%' and substr(new.id, 11) ~ '^[a-z0-9]{4,24}$' then
    insert into vitrin_kod (dev) values (substr(new.id, 11)) on conflict (dev) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists vitrin_kod_ver on public.docs;
create trigger vitrin_kod_ver after insert or update on public.docs for each row when (new.id like 'a:devices:%') execute function public.vitrin_kod_ver();
insert into public.vitrin_kod (dev)
  select substr(id, 11) from public.docs where id like 'a:devices:%' and substr(id, 11) ~ '^[a-z0-9]{4,24}$' order by updated_at
  on conflict (dev) do nothing;

-- Uygulama (yalnızca çalışanlar): cihaz -> link numarası.
create or replace function public.vitrin_kodlar() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.is_staff() then coalesce(jsonb_object_agg(dev, kod), '{}'::jsonb) else '{}'::jsonb end from vitrin_kod
$$;

-- Müşteri sayfası: link numarası -> cihaz.
create or replace function public.vitrin_kod_cihaz(p_kod integer) returns text
language sql stable security definer set search_path = public as $$
  select k.dev from vitrin_kod k join docs d on d.id = 'a:devices:' || k.dev and not d.deleted where k.kod = p_kod
$$;

-- Müşteri sayfası: satıştaki cihazlar, uygulamadaki vitrin sırasıyla (fotoğraf verisi yok, sadece anahtarı).
create or replace function public.vitrin_satista() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'shop', coalesce((select data->'v'->>'name' from docs where id = 'x:profile' and not deleted), ''),
    'devices', coalesce(jsonb_agg(jsonb_build_object(
      'id', substr(d.id, 11), 'kod', k.kod, 'name', d.data->'v'->>'name', 'brand', d.data->'v'->>'brand', 'storage', d.data->'v'->>'storage',
      'ram', nullif(d.data->'v'->>'ram', ''),
      'color', d.data->'v'->>'color', 'state', d.data->'v'->>'state', 'pil', d.data->'v'->'pil', 'price', d.data->'v'->'price',
      'foto', (select key from jsonb_array_elements_text(coalesce(d.data->'v'->'photos', jsonb_build_array('photo-' || substr(d.id, 11)))) with ordinality p(key, n)
               join docs x on x.id = 'x:' || p.key and not x.deleted and x.data->>'v' like 'data:image/%'
               where p.key like 'photo-' || substr(d.id, 11) || '%' order by p.n limit 1)
    ) order by (d.data->>'pos')::numeric desc nulls last, d.id), '[]'::jsonb))
  from docs d left join vitrin_kod k on k.dev = substr(d.id, 11)
  where d.id like 'a:devices:%' and not d.deleted and (d.data->'v'->>'soldAt') is null and coalesce(d.data->'v'->>'passive', 'false') <> 'true' and substr(d.id, 11) ~ '^[a-z0-9]{4,24}$'
$$;

-- Önizleme ve liste fotoğrafı: cihazın ilk fotoğrafı (satılmışsa yok). p_ilk: vitrindeki ilk fotoğraflı cihaz.
create or replace function public.vitrin_foto(p_id text default null, p_kod integer default null, p_ilk boolean default false) returns text
language plpgsql stable security definer set search_path = public as $$
declare did text; d jsonb; v text;
begin
  if p_ilk then
    select e->>'id' into did from jsonb_array_elements(public.vitrin_satista()->'devices') e where e->>'foto' is not null limit 1;
  elsif p_kod is not null then
    did := public.vitrin_kod_cihaz(p_kod);
  else
    did := p_id;
  end if;
  if did is null or did !~ '^[a-z0-9]{4,24}$' then return null; end if;
  select data->'v' into d from docs where id = 'a:devices:' || did and not deleted;
  if d is null or (d->>'soldAt') is not null or coalesce(d->>'passive', 'false') = 'true' then return null; end if;
  select x.data->>'v' into v from jsonb_array_elements_text(coalesce(d->'photos', jsonb_build_array('photo-' || did))) with ordinality k(key, n)
    join docs x on x.id = 'x:' || k.key and not x.deleted and x.data->>'v' like 'data:image/%'
    where k.key like 'photo-' || did || '%' order by k.n limit 1;
  return v;
end $$;

revoke all on function public.vitrin_kodlar() from public;
revoke all on function public.vitrin_kod_cihaz(integer) from public;
revoke all on function public.vitrin_satista() from public;
revoke all on function public.vitrin_foto(text, integer, boolean) from public;
grant execute on function public.vitrin_kodlar() to authenticated;
grant execute on function public.vitrin_kod_cihaz(integer) to anon, authenticated;
grant execute on function public.vitrin_satista() to anon, authenticated;
grant execute on function public.vitrin_foto(text, integer, boolean) to anon, authenticated;

-- Hazır link sayfası havuzunun büyüklüğü için (GitHub'daki otomatik iş okur).
create or replace function public.vitrin_havuz() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('max', coalesce((select max(kod) from vitrin_kod), 0),
    'shop', coalesce((select data->'v'->>'name' from docs where id = 'x:profile' and not deleted), ''))
$$;
revoke all on function public.vitrin_havuz() from public;
grant execute on function public.vitrin_havuz() to anon, authenticated;
