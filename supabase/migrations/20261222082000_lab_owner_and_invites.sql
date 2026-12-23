-- Lab access: one owner account, plus members the owner invites.
-- Also: a color per form, and a record of who was emailed a form's invite.
--
-- Who's who lives in lab_access. The owner's row is added by hand in the
-- Supabase SQL editor (see DEPLOY.md), so no email address sits in this
-- public repo:
--   insert into public.lab_access (email, role) values ('<owner email>', 'owner');
--
-- Only emails in lab_access can make a lab account. People invited to fill in
-- an invite-only form can still confirm their email, and nobody else can.

create table if not exists public.lab_access (
  email text primary key check (email = lower(btrim(email)) and email like '%_@_%._%'),
  role text not null default 'member' check (role in ('owner', 'member')),
  invited_at timestamptz not null default now()
);
-- Only one owner.
create unique index if not exists lab_access_one_owner on public.lab_access ((true)) where role = 'owner';
alter table public.lab_access enable row level security;

-- The signed-in person's lab role: 'owner', 'member', or null (not in the lab).
-- A lab account needs both an invite and a profile (made at sign-up).
create or replace function public.lab_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select a.role
  from public.lab_access a
  where a.email = lower((select auth.jwt()) ->> 'email')
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()));
$$;

create or replace function public.is_lab_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.lab_role() is not null;
$$;

create or replace function public.is_lab_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.lab_role() = 'owner', false);
$$;

revoke execute on function public.lab_role() from public, anon;
revoke execute on function public.is_lab_member() from public, anon;
revoke execute on function public.is_lab_owner() from public, anon;
grant execute on function public.lab_role() to authenticated;
grant execute on function public.is_lab_member() to authenticated;
grant execute on function public.is_lab_owner() to authenticated;

-- The owner sees, adds and removes members. Nobody else touches this table.
create policy "Owner sees the lab list" on public.lab_access
  for select to authenticated using ((select public.is_lab_owner()));
create policy "Owner invites members" on public.lab_access
  for insert to authenticated with check ((select public.is_lab_owner()) and role = 'member');
create policy "Owner removes members" on public.lab_access
  for delete to authenticated using ((select public.is_lab_owner()) and role = 'member');
grant select, insert, delete on public.lab_access to authenticated;

-- New accounts: lab sign-ups need an invite; form invitees need to be on a
-- published invite-only form's list. Anything else is turned away before any
-- email goes out.
create or replace function public.handle_new_lab_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  e text := lower(new.email);
begin
  if coalesce(new.raw_user_meta_data ->> 'respondent', '') = 'true' then
    if not exists (
      select 1 from public.forms f
      where f.status = 'published' and f.access = 'restricted'
        and e in (select lower(x) from unnest(f.allowed_emails) x)
    ) then
      raise exception 'not_invited' using errcode = '42501';
    end if;
    return new;
  end if;
  if not exists (select 1 from public.lab_access a where a.email = e) then
    raise exception 'lab_invite_only' using errcode = '42501';
  end if;
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

-- Forms and responses: only current lab members, each with their own forms.
-- Removing someone from the lab shuts them out at once.
drop policy if exists "Owner reads own forms" on public.forms;
drop policy if exists "Owner edits own forms" on public.forms;
drop policy if exists "Owner deletes own forms" on public.forms;
drop policy if exists "Lab members create forms" on public.forms;
create policy "Members read own forms" on public.forms
  for select to authenticated using ((select auth.uid()) = owner_id and (select public.is_lab_member()));
create policy "Members create forms" on public.forms
  for insert to authenticated with check ((select auth.uid()) = owner_id and (select public.is_lab_member()));
create policy "Members edit own forms" on public.forms
  for update to authenticated
  using ((select auth.uid()) = owner_id and (select public.is_lab_member()))
  with check ((select auth.uid()) = owner_id and (select public.is_lab_member()));
create policy "Members delete own forms" on public.forms
  for delete to authenticated using ((select auth.uid()) = owner_id and (select public.is_lab_member()));

drop policy if exists "Owner reads responses" on public.form_responses;
drop policy if exists "Owner deletes responses" on public.form_responses;
create policy "Members read responses to own forms" on public.form_responses
  for select to authenticated using (
    (select public.is_lab_member())
    and exists (select 1 from public.forms f where f.id = form_responses.form_id and f.owner_id = (select auth.uid()))
  );
create policy "Members delete responses to own forms" on public.form_responses
  for delete to authenticated using (
    (select public.is_lab_member())
    and exists (select 1 from public.forms f where f.id = form_responses.form_id and f.owner_id = (select auth.uid()))
  );

-- Sending answers: keep only answers to the form's own questions, check each
-- answer fits its question, cap lengths, and slow down floods.
create or replace function public.submit_form(p_slug text, p_answers jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.forms;
  q jsonb;
  a jsonb;
  t text;
  qid text;
  opts jsonb;
  lo numeric;
  hi numeric;
  clean jsonb := '{}'::jsonb;
  who text;
begin
  select * into f from public.forms where slug = lower(p_slug);
  if not found or public.form_gate(f) <> 'open' then
    raise exception 'This form is not open to you.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Answers must be an object.' using errcode = '22023';
  end if;
  if (select count(*) from public.form_responses r
      where r.form_id = f.id and r.created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Too many answers at once. Try again in a minute.' using errcode = '54000';
  end if;

  for q in select * from jsonb_array_elements(f.questions) loop
    qid := q ->> 'id';
    t := coalesce(q ->> 'type', 'short');
    a := p_answers -> qid;
    opts := coalesce(q -> 'options', '[]'::jsonb);

    -- Blank answers count as no answer.
    if a is null or jsonb_typeof(a) = 'null'
      or (jsonb_typeof(a) = 'string' and btrim(a #>> '{}') = '')
      or (jsonb_typeof(a) = 'array' and jsonb_array_length(a) = 0) then
      if coalesce((q ->> 'required')::boolean, false) then
        raise exception 'A required question has no answer.' using errcode = '22023';
      end if;
      continue;
    end if;

    if t = 'checkbox' then
      if jsonb_typeof(a) <> 'array'
        or exists (select 1 from jsonb_array_elements(a) x where jsonb_typeof(x) <> 'string')
        or (jsonb_array_length(opts) > 0 and exists (select 1 from jsonb_array_elements(a) x where not opts @> jsonb_build_array(x)))
        or jsonb_array_length(a) > greatest(jsonb_array_length(opts), 1) then
        raise exception 'An answer does not fit its question.' using errcode = '22023';
      end if;
    else
      if jsonb_typeof(a) <> 'string' then
        raise exception 'An answer does not fit its question.' using errcode = '22023';
      end if;
      if t in ('choice', 'dropdown') and jsonb_array_length(opts) > 0 and not opts @> jsonb_build_array(a) then
        raise exception 'An answer does not fit its question.' using errcode = '22023';
      elsif t = 'scale' then
        lo := coalesce((q -> 'scale' ->> 'min')::numeric, 0);
        hi := coalesce((q -> 'scale' ->> 'max')::numeric, 10);
        if (a #>> '{}') !~ '^\d{1,2}$' or (a #>> '{}')::numeric not between lo and hi then
          raise exception 'An answer does not fit its question.' using errcode = '22023';
        end if;
      elsif t = 'date' and (a #>> '{}') !~ '^\d{4}-\d{2}-\d{2}$' then
        raise exception 'An answer does not fit its question.' using errcode = '22023';
      elsif t = 'short' and length(a #>> '{}') > 500 then
        raise exception 'An answer is too long.' using errcode = '22001';
      elsif length(a #>> '{}') > 5000 then
        raise exception 'An answer is too long.' using errcode = '22001';
      end if;
    end if;
    clean := clean || jsonb_build_object(qid, a);
  end loop;

  who := case when f.access = 'restricted' then lower((select auth.jwt()) ->> 'email') end;
  if who is not null and exists (
    select 1 from public.form_responses r where r.form_id = f.id and r.respondent_email = who
  ) then
    raise exception 'You have already answered this form.' using errcode = '23505';
  end if;
  insert into public.form_responses (form_id, answers, respondent_email)
  values (f.id, clean, who);
end;
$$;
revoke execute on function public.submit_form(text, jsonb) from public;
grant execute on function public.submit_form(text, jsonb) to anon, authenticated;

-- Leftover table rights the site never uses.
revoke truncate, trigger, references on public.profiles, public.forms, public.form_responses, public.lab_access from anon, authenticated;
revoke all on public.lab_access from anon;

-- Each form's own outline color (hex), and who has been emailed the invite.
alter table public.forms add column if not exists color text check (color ~ '^#[0-9a-f]{6}$');
alter table public.forms add column if not exists invites_sent text[] not null default '{}';

-- open_form also gives the form's color, so the shared page can use it.
create or replace function public.open_form(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  f public.forms;
  gate text;
begin
  select * into f from public.forms where slug = lower(p_slug);
  if not found then
    return jsonb_build_object('state', 'closed');
  end if;
  gate := public.form_gate(f);
  if gate <> 'open' then
    return jsonb_build_object('state', gate);
  end if;
  if f.access = 'restricted' and exists (
    select 1 from public.form_responses r
    where r.form_id = f.id and r.respondent_email = lower((select auth.jwt()) ->> 'email')
  ) then
    -- An empty question list keeps older copies of the site from breaking.
    return jsonb_build_object('state', 'answered', 'form', jsonb_build_object('slug', f.slug, 'title', f.title, 'questions', '[]'::jsonb, 'color', f.color));
  end if;
  return jsonb_build_object(
    'state', 'open',
    'form', jsonb_build_object('slug', f.slug, 'title', f.title, 'description', f.description, 'questions', f.questions, 'access', f.access, 'color', f.color)
  );
end;
$$;

revoke execute on function public.open_form(text) from public;
grant execute on function public.open_form(text) to anon, authenticated;
