-- Phase 1 foundation: roles, profiles, audit log. Later phases add the remaining tables.
create extension if not exists postgis;
create type user_role as enum ('patient','pharmacy','hospital','admin');
create type verification_status as enum ('draft','pending','approved','rejected','suspended');

create table profiles(
  id uuid primary key references auth.users on delete cascade,
  role user_role not null default 'patient',
  full_name text, phone text, language text not null default 'en' check(language in('en','ta','hi')),
  status text not null default 'active' check(status in('active','suspended')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table audit_logs(
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id), action text not null, entity text, entity_id uuid,
  details jsonb, created_at timestamptz not null default now());
create index on audit_logs(created_at desc);

-- Role is decided on the server side. 'admin' can never be chosen at sign-up.
create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into profiles(id, role, full_name) values(new.id,
    case when new.raw_user_meta_data->>'role' in ('pharmacy','hospital') then (new.raw_user_meta_data->>'role')::user_role else 'patient' end,
    new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create function is_admin() returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from profiles where id=auth.uid() and role='admin' and status='active') $$;

alter table profiles enable row level security; alter table audit_logs enable row level security;
create policy "own profile read" on profiles for select using(id=auth.uid() or is_admin());
-- Users may edit their own details, but never role or status (enforced by trigger below).
create policy "own profile update" on profiles for update using(id=auth.uid()) with check(id=auth.uid());
create function lock_role() returns trigger language plpgsql as $$
begin
  if not is_admin() and (new.role<>old.role or new.status<>old.status) then raise exception 'role and status are admin-controlled'; end if;
  new.updated_at=now(); return new;
end $$;
create trigger profiles_lock before update on profiles for each row execute function lock_role();
create policy "admin reads audit" on audit_logs for select using(is_admin());
