-- One response per person.
-- Invite-only forms: one response per confirmed email, enforced here in the
-- database. (Forms open to anyone with the link have no sign-in, so the site
-- remembers on the person's device instead.)

create unique index if not exists form_responses_one_per_email
  on public.form_responses (form_id, respondent_email)
  where respondent_email is not null;

-- Opening a form: an invitee who already answered sees "already answered".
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
    return jsonb_build_object('state', 'answered', 'form', jsonb_build_object('slug', f.slug, 'title', f.title, 'questions', '[]'::jsonb));
  end if;
  return jsonb_build_object(
    'state', 'open',
    'form', jsonb_build_object('slug', f.slug, 'title', f.title, 'description', f.description, 'questions', f.questions)
  );
end;
$$;

-- Sending answers: a second response from the same invitee is turned away.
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
  who text;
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
  who := case when f.access = 'restricted' then lower((select auth.jwt()) ->> 'email') end;
  if who is not null and exists (
    select 1 from public.form_responses r where r.form_id = f.id and r.respondent_email = who
  ) then
    raise exception 'You have already answered this form.' using errcode = '23505';
  end if;
  insert into public.form_responses (form_id, answers, respondent_email)
  values (f.id, p_answers, who);
end;
$$;

revoke execute on function public.open_form(text) from public;
revoke execute on function public.submit_form(text, jsonb) from public;
grant execute on function public.open_form(text) to anon, authenticated;
grant execute on function public.submit_form(text, jsonb) to anon, authenticated;
