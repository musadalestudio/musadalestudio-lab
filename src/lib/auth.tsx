/**
 * Who's signed in, shared with every page.
 * `useAuth()` gives the session, the person's name, and sign-up / log-in / log-out.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';

import { DOOR } from './door';
import { confirmLinkFailed, fromConfirmLink, supabase } from './supabase';

type AuthState = {
  session: Session | null;
  /** True only for lab accounts. People who confirmed an email to fill in a form are signed in but not members. */
  member: boolean;
  /** 'owner' (the one studio account), 'member' (invited), or null. */
  role: LabRole | null;
  name: string | null;
  loading: boolean;
  signUp: (name: string, email: string, password: string) => Promise<{ error?: string; needsConfirm?: boolean }>;
  logIn: (email: string, password: string) => Promise<{ error?: string }>;
  logOut: () => Promise<void>;
};

export type LabRole = 'owner' | 'member';

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  // The profile row (lab accounts only), keyed by whose it is.
  const [profile, setProfile] = useState<{ id: string; name: string | null; role: LabRole | null } | null>(null);
  const [checked, setChecked] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (fromConfirmLink || confirmLinkFailed) {
        // A confirm link signs people in by itself. End that sign-in and send
        // them to the log-in page, so only their password gets them in.
        if (data.session) await supabase.auth.signOut();
        const target = `${DOOR}/login?${confirmLinkFailed ? 'link=expired' : 'confirmed=1'}`;
        if (window.location.pathname + window.location.search !== target || window.location.hash) {
          window.location.replace(target);
          return; // the page reloads on the log-in screen
        }
        setSession(null);
      } else {
        setSession(data.session);
      }
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // Whenever someone signs in: their lab role (from the invite list) and name.
  useEffect(() => {
    if (!session) return;
    const id = session.user.id;
    Promise.all([
      supabase.rpc('lab_role'),
      supabase.from('profiles').select('name').eq('id', id).maybeSingle(),
    ]).then(([r, p]) => {
      const role = (r.data as LabRole | null) ?? null;
      setProfile(role && p.data ? { id, name: p.data.name, role } : null);
      setChecked(id);
    });
  }, [session]);

  // Until the profile loads, use the name typed at sign-up.
  const name = session
    ? (profile?.id === session.user.id ? profile.name : null) ??
      ((session.user.user_metadata?.name as string | undefined) ?? null)
    : null;

  const member = !!session && profile?.id === session.user.id;
  const role = member ? (profile?.role ?? null) : null;
  const checking = !!session && checked !== session.user.id;

  const value: AuthState = {
    session,
    member,
    role,
    name,
    loading: loading || checking,
    async signUp(n, email, password) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { name: n.trim() }, emailRedirectTo: `${window.location.origin}${DOOR}/login?confirmed=1` },
      });
      if (error) return { error: friendly(error.message) };
      // If the project asks people to confirm their email, there's no session yet.
      return { needsConfirm: !data.session };
    },
    async logIn(email, password) {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      return error ? { error: friendly(error.message) } : {};
    },
    async logOut() {
      await supabase.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** Turn Supabase's error messages into something kinder. */
function friendly(message: string) {
  const m = message.toLowerCase();
  if (m.includes('database error saving new user')) return 'This lab is invite-only. Ask the studio to add your email first.';
  if (m.includes('invalid login')) return "That email and password don't match. Try again?";
  if (m.includes('email not confirmed')) return 'Almost there. Confirm your email from the link in your inbox first.';
  if (m.includes('already registered')) return 'There’s already an account with this email. Try logging in.';
  if (m.includes('password')) return 'Your password needs at least 8 characters.';
  if (m.includes('rate limit')) return 'Too many tries for now. Give it a few minutes.';
  return 'Oops, that one slipped through our fingers. Let’s try again.';
}
