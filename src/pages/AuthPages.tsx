import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';

import { Button } from '../components/Button';
import { PillTabs } from '../components/PillTabs';
import { TextField } from '../components/TextField';
import { useAuth } from '../lib/auth';
import { DOOR } from '../lib/door';

type Mode = 'login' | 'signup';

const MODES: { value: Mode; label: string }[] = [
  { value: 'login', label: 'Log in' },
  { value: 'signup', label: 'New account' },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * One card for both log in and new account, with a tab switch at the top,
 * like the counter in the app. The door's /login and /signup open the matching tab.
 */
export function AuthCard({ initial }: { initial: Mode }) {
  const { member: session, logIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const arrived = new URLSearchParams(location.search);
  const notice = arrived.has('confirmed')
    ? 'Your email is confirmed. Log in to get into the lab.'
    : arrived.get('link') === 'expired'
      ? 'That link has expired or was already used. Log in, or make your account again.'
      : null;
  const [mode, setMode] = useState<Mode>(initial);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (session) return <Navigate to={from} replace />;

  function switchTo(next: Mode) {
    setMode(next);
    setError(null);
    navigate(`${DOOR}/${next}`, { replace: true, state: { from } });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (mode === 'signup' && !name.trim()) return setError('What should we call you?');
    if (!EMAIL.test(email.trim())) return setError('That email looks a little off. Mind checking it?');
    if (mode === 'login' && !password) return setError('Pop your password in too.');
    if (mode === 'signup' && password.length < 8) return setError('Your password needs at least 8 characters.');
    setBusy(true);
    setError(null);
    if (mode === 'login') {
      const res = await logIn(email, password);
      setBusy(false);
      if (res.error) setError(res.error);
      else navigate(from, { replace: true });
    } else {
      const res = await signUp(name, email, password);
      setBusy(false);
      if (res.error) setError(res.error);
      else if (res.needsConfirm) setSentTo(email.trim());
    }
  }

  if (sentTo) {
    return (
      <section className="auth">
        <div className="card">
          <h1>Check your inbox</h1>
          <p className="lead">
            We sent a link to <strong>{sentTo}</strong>. Tap it to confirm your email, then come back and log in.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setSentTo(null);
              switchTo('login');
            }}>
            Back to log in
          </Button>
        </div>
      </section>
    );
  }

  const login = mode === 'login';
  return (
    <section className="auth">
      <form className="card" onSubmit={submit} noValidate>
        <PillTabs label="Log in or make an account" tabs={MODES} value={mode} onChange={switchTo} className="full" />
        <div className="card-head">
          <h1>{login ? 'Welcome back' : 'New account'}</h1>
          <p className="lead">{login ? 'Log in to get into the lab.' : 'Make an account to get into the lab.'}</p>
        </div>
        {notice && login ? (
          <p className="notice" role="status">
            {notice}
          </p>
        ) : null}
        {!login ? (
          <TextField label="Name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        ) : null}
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField
          label="Password"
          secret
          autoComplete={login ? 'current-password' : 'new-password'}
          hint={login ? undefined : 'At least 8 characters.'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" loading={busy}>
          {login ? 'Log in' : 'Make my account'}
        </Button>
        <p className="switch">
          <Link to={DOOR}>Back</Link>
        </p>
      </form>
    </section>
  );
}
