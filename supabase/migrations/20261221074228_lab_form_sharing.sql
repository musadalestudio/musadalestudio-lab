-- Studio lab: neat form links, share access (anyone / only added emails),
-- and a public side that reveals nothing of the lab.

-- 1. Short, neat link codes, like /f/k7m2qz9p (no look-alike letters).
create or replace function public.gen_form_slug()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  bytes bytea := uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid());
  out text := '';
begin
  for i in 0..7 loop
    out := out || substr(alphabet, (get_byte(bytes, i * 2) % 31) + 1, 1);
  end loop;
  return out;
end;
$$;

alter table public.forms
  add column slug text not null default public.gen_form_slug() unique
    check (slug ~ '^[a-z0-9-]{4,40}$'),
  add column access text not null default 'anyone' check (access in ('anyone', 'restricted')),
  add column allowed_emails text[] not null default '{}' check (cardinality(allowed_emails) <= 500);

comment on column public.forms.access is 'anyone = anyone with the link; restricted = only the emails in allowed_emails, after they confirm their email.';

-- Who sent a response, for forms limited to added emails.
alter table public.form_responses add column respondent_email text;

-- 2. Lab members vs people filling in forms.
-- People who confirm their email to fill in a restricted form get a login too,
-- but they are not lab members: no profile, no forms of their own.
create or replace function public.handle_new_lab_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'respondent', '') = 'true' then
    return new;
  end if;
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create or replace function public.is_lab_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()));
$$;
revoke execute on function public.is_lab_member() from public, anon;
grant execute on function public.is_lab_member() to authenticated;

drop policy "Owner creates forms" on public.forms;
create policy "Lab members create forms" on public.forms for insert to authenticated
  with check ((select auth.uid()) = owner_id and (select public.is_lab_member()));

-- 3. The public side goes only through two functions below, so nobody outside
-- can read form rows directly (no owner, no email list, nothing of the lab).
drop policy "Anyone reads published forms" on public.forms;
drop policy "Anyone answers a published form" on public.form_responses;
revoke select on public.forms from anon;
revoke insert on public.form_responses from anon, authenticated;

-- May the person asking fill in this form?
create or replace function public.form_gate(f public.forms)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when f.status <> 'published' then 'closed'
    when f.access = 'anyone' then 'open'
    when lower(coalesce((select auth.jwt()) ->> 'email', '')) in (select lower(e) from unnest(f.allowed_emails) e) then 'open'
    when (select auth.uid()) is null then 'sign_in'
    else 'not_allowed'
  end;
$$;
revoke execute on function public.form_gate(public.forms) from public, anon, authenticated;

-- Open a form by its link code. Gives back only what the person filling it in needs.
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
  return jsonb_build_object(
    'state', 'open',
    'form', jsonb_build_object('slug', f.slug, 'title', f.title, 'description', f.description, 'questions', f.questions)
  );
end;
$$;

-- Send answers. Checks the form is open to this person and required questions are answered.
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
begin
  select * into f from public.forms where slug = lower(p_slug);
  if not found or public.form_gate(f) <> 'open' then
    raise exception 'This form is not open to you.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Answers must be an object.' using errcode = '22023';
  end if;
  for q in select * from jsonb_array_elements(f.questions) loop
    if coalesce((q ->> 'required')::boolean, false) then
      a := p_answers -> (q ->> 'id');
      if a is null
        or (jsonb_typeof(a) = 'string' and btrim(a #>> '{}') = '')
        or (jsonb_typeof(a) = 'array' and jsonb_array_length(a) = 0) then
        raise exception 'A required question has no answer.' using errcode = '22023';
      end if;
    end if;
  end loop;
  insert into public.form_responses (form_id, answers, respondent_email)
  values (
    f.id,
    p_answers,
    case when f.access = 'restricted' then lower((select auth.jwt()) ->> 'email') end
  );
end;
$$;

revoke execute on function public.open_form(text) from public;
revoke execute on function public.submit_form(text, jsonb) from public;
grant execute on function public.open_form(text) to anon, authenticated;
grant execute on function public.submit_form(text, jsonb) to anon, authenticated;
-- The link code is made by a column default, so signed-in lab members need it.
revoke execute on function public.gen_form_slug() from public, anon;
grant execute on function public.gen_form_slug() to authenticated;
