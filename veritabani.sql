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
