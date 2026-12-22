-- Jeq website — Supabase schema.
--
-- Paste this into the Supabase SQL editor for the project that backs
-- jeq.vercel.app (Dashboard → SQL → New query → Run). It is idempotent, so
-- re-running it after a change is safe.
--
-- Accounts themselves live in Supabase Auth (`auth.users`). Everything the
-- site needs to *show* about an account lives in `public.profiles`, one row per
-- user, created by a trigger on sign-up. The browser only ever holds the anon
-- key, so row level security is what keeps one account out of another's row.

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  role text not null default 'writer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Public-facing account details for a Jeq website account. One row per auth.users row.';

-- Length caps only. The form's limits are a convenience; REST callers can send
-- any string. `role` is a cosmetic preference the user picks at sign-up and
-- must never be treated as an authorization claim.
alter table public.profiles drop constraint if exists profiles_name_length;
alter table public.profiles add constraint profiles_name_length check (char_length(name) <= 120);
alter table public.profiles drop constraint if exists profiles_email_length;
alter table public.profiles add constraint profiles_email_length check (char_length(email) <= 320);
alter table public.profiles drop constraint if exists profiles_role_length;
alter table public.profiles add constraint profiles_role_length check (char_length(role) <= 40);

alter table public.profiles enable row level security;
-- FORCE RLS also covers the table owner. On Supabase, `postgres` and
-- `service_role` have BYPASSRLS, so the real protection is the grants and
-- policies below, not this line.
alter table public.profiles force row level security;

-- Column-level grants: a signed-in user may read their row and change only the
-- two fields the site actually lets them own. `email` and `created_at` stay in
-- step with auth.users, and `id` is the primary key.
revoke all on public.profiles from public;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, role) on public.profiles to authenticated;

drop policy if exists "profiles: owner can read" on public.profiles;
create policy "profiles: owner can read"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles: owner can update" on public.profiles;
create policy "profiles: owner can update"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No insert or delete policy: rows are created by the sign-up trigger below and
-- removed by the `on delete cascade` when the auth user is deleted.

-- ---------------------------------------------------------------------------
-- timestamps
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Triggers do not check EXECUTE, and PostgREST does not expose functions that
-- return `trigger`, but revoke the default PUBLIC grant anyway.
revoke execute on function public.touch_updated_at() from public, anon, authenticated;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row
  execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- sign-up trigger
-- ---------------------------------------------------------------------------

-- The site passes `name` and `role` as user metadata on signUp:
--   options.data = { name, role }
-- Copy them into the profile so the row exists before the first page load.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, email, role)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(new.email, ''),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'role'), ''), 'writer')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- backfill
-- ---------------------------------------------------------------------------

-- Accounts created before this file ran (for example during a manual test)
-- get their profile row here.
insert into public.profiles (id, name, email, role)
select
  users.id,
  coalesce(
    nullif(trim(users.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(users.email, ''), '@', 1)
  ),
  coalesce(users.email, ''),
  coalesce(nullif(trim(users.raw_user_meta_data ->> 'role'), ''), 'writer')
from auth.users as users
on conflict (id) do nothing;
