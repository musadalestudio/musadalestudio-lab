/** Who can be in the lab. Only the owner account can read or change this list. */
import { supabase } from './supabase';

export type LabPerson = { email: string; role: 'owner' | 'member'; invited_at: string };

export async function listLabPeople(): Promise<LabPerson[]> {
  const { data, error } = await supabase.from('lab_access').select('email, role, invited_at').order('invited_at');
  if (error) throw new Error(error.message);
  return (data ?? []) as LabPerson[];
}

export async function inviteLabMember(email: string) {
  const { error } = await supabase.from('lab_access').insert({ email: email.trim().toLowerCase(), role: 'member' });
  if (error?.code === '23505') throw new Error('That email is already on the list.');
  if (error) throw new Error('Couldn’t add that email. Try again?');
}

export async function removeLabMember(email: string) {
  const { error } = await supabase.from('lab_access').delete().eq('email', email).eq('role', 'member');
  if (error) throw new Error('Couldn’t remove that email. Try again?');
}
