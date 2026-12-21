/**
 * The lab's single connection to Supabase (database + sign-in).
 * The URL and publishable key come from .env.local (see .env.example).
 */
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

if (!url || !key) {
  throw new Error('Missing Supabase settings. Copy .env.example to .env.local and restart.');
}

/**
 * Did this page open from a "confirm your email" link? Read before the client
 * starts, because it clears the link's details from the address. The lab never
 * keeps that sign-in: the person confirms, then logs in with their password.
 */
// Shared forms are left alone: invitees confirm their email there to fill one in.
const onForm = window.location.pathname.startsWith('/f/');
const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
export const fromConfirmLink =
  !onForm && (hash.get('type') === 'signup' || new URLSearchParams(window.location.search).has('confirmed'));
export const confirmLinkFailed = !onForm && !!hash.get('error_description');

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
