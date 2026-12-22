-- open_form also says who the form is open to, so the site only uses its
-- per-device memory on forms open to anyone (invite-only is checked by email).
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
    'form', jsonb_build_object('slug', f.slug, 'title', f.title, 'description', f.description, 'questions', f.questions, 'access', f.access)
  );
end;
$$;

revoke execute on function public.open_form(text) from public;
grant execute on function public.open_form(text) to anon, authenticated;
