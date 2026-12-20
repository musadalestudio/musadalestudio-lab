-- Studio lab: people who can sign in to the lab.
-- Supabase Auth keeps the email and password (in auth.users).
-- This table keeps the extra bit we ask for at sign-up: the person's name.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'One row per lab account. Made automatically when someone signs up.';

-- Row Level Security: nobody sees anything unless a policy below allows it.
alter table public.profiles enable row level security;

-- You can read your own profile.
create policy "Read own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

-- You can change your own profile (for example, your name).
create policy "Update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No insert or delete policies: the trigger below makes the row,
-- and deleting the account removes it (on delete cascade).
revoke all on public.profiles from anon;

-- Keep updated_at fresh on every change.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- When someone signs up, make their profile from the name they typed.
create or replace function public.handle_new_lab_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

-- Only the trigger should run this, never the website directly.
revoke execute on function public.handle_new_lab_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_lab_user();
