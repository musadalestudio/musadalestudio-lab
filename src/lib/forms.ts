/**
 * Everything the lab does with forms, in one place: list, create, save,
 * publish, share, delete, fill in, and read responses. Pages call these and
 * never talk to the database directly.
 *
 * The public side (people filling in a shared form) only goes through two
 * database functions, open_form and submit_form, so a shared link gives away
 * the form and nothing else.
 */
import { supabase } from './supabase';
import {
  normalize,
  type Answers,
  type FormAccess,
  type FormResponse,
  type FormStatus,
  type LabForm,
  type OpenState,
  type PublicForm,
} from './formTypes';

const FIELDS = 'id, slug, title, description, questions, status, access, allowed_emails, updated_at';

function toForm(row: Record<string, unknown>): LabForm {
  return {
    id: row.id as string,
    slug: (row.slug as string) ?? '',
    title: (row.title as string) ?? '',
    description: (row.description as string) ?? '',
    questions: ((row.questions as unknown[]) ?? []).map((q) => normalize(q as object)),
    status: row.status as FormStatus,
    access: ((row.access as FormAccess) ?? 'anyone'),
    allowed_emails: (row.allowed_emails as string[]) ?? [],
    updated_at: row.updated_at as string | undefined,
  };
}

function fail(error: { message: string } | null): never | void {
  if (error) throw new Error(error.message);
}

/** Your forms, newest change first, with how many responses each has. */
export async function listForms(ownerId: string): Promise<LabForm[]> {
  const { data, error } = await supabase
    .from('forms')
    .select(`${FIELDS}, form_responses(count)`)
    .eq('owner_id', ownerId)
    .order('updated_at', { ascending: false });
  fail(error);
  return (data ?? []).map((row) => ({
    ...toForm(row),
    response_count: (row.form_responses as { count: number }[] | undefined)?.[0]?.count ?? 0,
  }));
}

export async function createForm(): Promise<LabForm> {
  const { data, error } = await supabase
    .from('forms')
    .insert({ title: 'Untitled form', questions: [] })
    .select(FIELDS)
    .single();
  fail(error);
  return toForm(data!);
}

export async function getForm(id: string): Promise<LabForm | null> {
  const { data, error } = await supabase.from('forms').select(FIELDS).eq('id', id).maybeSingle();
  fail(error);
  return data ? toForm(data) : null;
}

export async function saveForm(
  form: Pick<LabForm, 'id' | 'title' | 'description' | 'questions' | 'access' | 'allowed_emails'>,
) {
  const { error } = await supabase
    .from('forms')
    .update({
      title: form.title,
      description: form.description,
      questions: form.questions,
      access: form.access,
      allowed_emails: form.allowed_emails.map((e) => e.trim().toLowerCase()),
    })
    .eq('id', form.id);
  fail(error);
}

export async function setStatus(id: string, status: FormStatus) {
  const { error } = await supabase
    .from('forms')
    .update({ status, published_at: status === 'published' ? new Date().toISOString() : null })
    .eq('id', id);
  fail(error);
}

export async function deleteForm(id: string) {
  const { error } = await supabase.from('forms').delete().eq('id', id);
  fail(error);
}

/** Open a shared form by its link code. */
export async function openForm(slug: string): Promise<{ state: OpenState; form?: PublicForm }> {
  const { data, error } = await supabase.rpc('open_form', { p_slug: slug });
  fail(error);
  const res = data as { state: OpenState; form?: PublicForm };
  if (res.form) res.form = { ...res.form, questions: res.form.questions.map((q) => normalize(q)) };
  return res;
}

export async function submitForm(slug: string, answers: Answers) {
  const { error } = await supabase.rpc('submit_form', { p_slug: slug, p_answers: answers });
  fail(error);
}

/**
 * For forms limited to added emails: email the person a link that confirms
 * their address and brings them back to the form. Their login is marked as
 * "respondent", so it never becomes a lab account.
 * `verified` is only true in the preview, where there's no email.
 */
export async function requestFormAccess(email: string): Promise<{ verified?: boolean }> {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { shouldCreateUser: true, data: { respondent: true }, emailRedirectTo: window.location.href },
  });
  fail(error);
  return {};
}

/** Forget the confirmed email on this device (to try a different one). */
export async function forgetFormAccess() {
  await supabase.auth.signOut();
}

export async function listResponses(formId: string): Promise<FormResponse[]> {
  const { data, error } = await supabase
    .from('form_responses')
    .select('id, answers, created_at, respondent_email')
    .eq('form_id', formId)
    .order('created_at', { ascending: false });
  fail(error);
  return (data ?? []) as FormResponse[];
}

export async function deleteResponse(id: string) {
  const { error } = await supabase.from('form_responses').delete().eq('id', id);
  fail(error);
}

/**
 * The address people use to fill in a published form. Shared forms live on
 * their own neutral site (VITE_FORMS_URL), so the link never shows the lab.
 * Without it set (like when running locally), the lab's own address is used.
 */
export function publicLink(slug: string) {
  const base = (import.meta.env.VITE_FORMS_URL as string | undefined)?.replace(/\/+$/, '') || window.location.origin;
  return `${base}/f/${slug}`;
}
