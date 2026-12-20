-- Studio lab: forms (like Google Forms) and the answers people send in.

-- Fix: let signed-in people actually read and rename their own profile.
-- (New Supabase projects don't grant table access by default; RLS still limits it to your own row.)
grant select on public.profiles to authenticated;
grant update (name) on public.profiles to authenticated;

-- A form. Its questions live in one JSON list, in order.
create table public.forms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default 'Untitled form' check (char_length(title) <= 200),
  description text not null default '' check (char_length(description) <= 4000),
  questions jsonb not null default '[]'::jsonb
    check (jsonb_typeof(questions) = 'array' and pg_column_size(questions) < 200000),
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.forms is 'Lab forms. Draft = only the owner sees it. Published = anyone with the link can fill it in.';
create index forms_owner_updated_idx on public.forms (owner_id, updated_at desc);

create trigger forms_touch_updated_at
  before update on public.forms
  for each row execute function public.touch_updated_at();

-- One filled-in form.
create table public.form_responses (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references public.forms (id) on delete cascade,
  answers jsonb not null
    check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) < 100000),
  created_at timestamptz not null default now()
);

comment on table public.form_responses is 'Answers sent to a published form. Only the form owner can read them.';
create index form_responses_form_idx on public.form_responses (form_id, created_at desc);

alter table public.forms enable row level security;
alter table public.form_responses enable row level security;

-- Forms: the owner does everything with their own forms.
create policy "Owner reads own forms" on public.forms for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "Owner creates forms" on public.forms for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "Owner edits own forms" on public.forms for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Owner deletes own forms" on public.forms for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- Anyone (even logged out) can read a form once it's published, to fill it in.
create policy "Anyone reads published forms" on public.forms for select to anon, authenticated
  using (status = 'published');

-- Responses: anyone can send one, but only to a published form.
create policy "Anyone answers a published form" on public.form_responses for insert to anon, authenticated
  with check (exists (select 1 from public.forms f where f.id = form_id and f.status = 'published'));

-- Only the form's owner can read or delete its responses.
create policy "Owner reads responses" on public.form_responses for select to authenticated
  using (exists (select 1 from public.forms f where f.id = form_id and f.owner_id = (select auth.uid())));
create policy "Owner deletes responses" on public.form_responses for delete to authenticated
  using (exists (select 1 from public.forms f where f.id = form_id and f.owner_id = (select auth.uid())));

-- Table access (RLS above still decides which rows).
grant select, insert, update, delete on public.forms to authenticated;
grant select (id, title, description, questions, status) on public.forms to anon;
grant insert on public.form_responses to anon, authenticated;
grant select, delete on public.form_responses to authenticated;
