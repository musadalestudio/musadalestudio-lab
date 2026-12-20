/**
 * Everything the lab does with forms, in one place: list, create, save,
 * publish, delete, fill in, and read responses. Pages call these and never
 * talk to the database directly.
 */
import { supabase } from './supabase';
import { normalize, type Answers, type FormResponse, type FormStatus, type LabForm } from './formTypes';

const FIELDS = 'id, title, description, questions, status, updated_at';

function toForm(row: Record<string, unknown>): LabForm {
  return {
    id: row.id as string,
    title: (row.title as string) ?? '',
    description: (row.description as string) ?? '',
    questions: ((row.questions as unknown[]) ?? []).map((q) => normalize(q as object)),
    status: row.status as FormStatus,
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

export async function saveForm(form: Pick<LabForm, 'id' | 'title' | 'description' | 'questions'>) {
  const { error } = await supabase
    .from('forms')
    .update({ title: form.title, description: form.description, questions: form.questions })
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

/** For the public fill-in page: only works when the form is published. */
export async function getPublishedForm(id: string): Promise<LabForm | null> {
  const { data, error } = await supabase
    .from('forms')
    .select('id, title, description, questions, status')
    .eq('id', id)
    .eq('status', 'published')
    .maybeSingle();
  fail(error);
  return data ? toForm(data) : null;
}

export async function submitResponse(formId: string, answers: Answers) {
  // No .select() here: people filling in a form can't read responses back.
  const { error } = await supabase.from('form_responses').insert({ form_id: formId, answers });
  fail(error);
}

export async function listResponses(formId: string): Promise<FormResponse[]> {
  const { data, error } = await supabase
    .from('form_responses')
    .select('id, answers, created_at')
    .eq('form_id', formId)
    .order('created_at', { ascending: false });
  fail(error);
  return (data ?? []) as FormResponse[];
}

export async function deleteResponse(id: string) {
  const { error } = await supabase.from('form_responses').delete().eq('id', id);
  fail(error);
}

/** The address people use to fill in a published form. */
export function publicLink(id: string) {
  return `${window.location.origin}/f/${id}`;
}
