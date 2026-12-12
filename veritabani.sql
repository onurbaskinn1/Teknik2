-- Teknik2 veritabanı. Supabase > SQL Editor'e tamamını yapıştırıp "Run" de.
create table if not exists public.staff ( email text primary key );
create table if not exists public.docs (
  id text primary key,
  data jsonb not null,
  deleted boolean not null default false,
  updated_at timestamptz not null default clock_timestamp(),
  updated_by text
);
create index if not exists docs_updated on public.docs (updated_at);

create or replace function public.touch_doc() returns trigger language plpgsql as $$
begin
  new.updated_at := clock_timestamp();
  new.updated_by := auth.jwt() ->> 'email';
  return new;
end $$;
drop trigger if exists docs_touch on public.docs;
create trigger docs_touch before insert or update on public.docs for each row execute function public.touch_doc();

create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where lower(email) = lower(auth.jwt() ->> 'email'))
$$;

-- Güvenlik: yalnızca çalışan listesindeki, giriş yapmış kişiler erişebilir.
alter table public.staff enable row level security;
alter table public.docs enable row level security;
revoke all on public.staff, public.docs from anon, authenticated;
grant select, insert, update on public.docs to authenticated;
revoke execute on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated;
drop policy if exists staff_read on public.docs;
drop policy if exists staff_add on public.docs;
drop policy if exists staff_change on public.docs;
create policy staff_read on public.docs for select to authenticated using (public.is_staff());
create policy staff_add on public.docs for insert to authenticated with check (public.is_staff());
create policy staff_change on public.docs for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- Kendi e-postanı ve çalışanlarınkini yaz, sonra çalıştır:
-- insert into public.staff (email) values ('sen@ornek.com'), ('calisan@ornek.com');

-- Vitrin paylaşımı: müşteriye gönderilen linkte cihazın yalnızca müşterinin görmesi gereken bilgileri döner.
-- Alış fiyatı, IMEI, ekleyen kişi ve diğer kayıtlar asla dönmez. Supabase > SQL Editor'de bir kez çalıştır.
create or replace function public.vitrin_cihaz(p_id text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d jsonb; pr jsonb; pics jsonb;
begin
  if p_id is null or p_id !~ '^[a-z0-9]{4,24}$' then return null; end if;
  select data->'v' into d from docs where id = 'a:devices:' || p_id and not deleted;
  if d is null then return null; end if;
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
