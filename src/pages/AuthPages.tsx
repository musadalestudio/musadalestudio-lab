import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';

import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { useAuth } from '../lib/auth';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Login() {
  const { session, logIn } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to={from} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) return setError('That email looks a little off. Mind checking it?');
    if (!password) return setError('Pop your password in too.');
    setBusy(true);
    setError(null);
    const res = await logIn(email, password);
    setBusy(false);
    if (res.error) setError(res.error);
    else navigate(from, { replace: true });
  }

  return (
    <section className="auth">
      <form className="card" onSubmit={submit} noValidate>
        <h1>Welcome back</h1>
        <p className="lead">Log in to get into the lab.</p>
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField
          label="Password"
          secret
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error ? <p className="error" role="alert">{error}</p> : null}
        <Button type="submit" loading={busy}>
          Log in
        </Button>
        <p className="switch">
          New here? <Link to="/signup">Make an account</Link>
        </p>
      </form>
    </section>
  );
}

export function Signup() {
  const { session, signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (session) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError('What should we call you?');
    if (!EMAIL.test(email.trim())) return setError('That email looks a little off. Mind checking it?');
    if (password.length < 8) return setError('Your password needs at least 8 characters.');
    setBusy(true);
    setError(null);
    const res = await signUp(name, email, password);
    setBusy(false);
    if (res.error) setError(res.error);
    else if (res.needsConfirm) setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <section className="auth">
        <div className="card">
          <h1>Check your inbox</h1>
          <p className="lead">
            We sent a link to <strong>{sentTo}</strong>. Tap it to confirm your email, then come back and log in.
          </p>
          <Link to="/login" className="btn btn-outline">
            Back to log in
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="auth">
      <form className="card" onSubmit={submit} noValidate>
        <h1>New account</h1>
        <p className="lead">Make an account to get into the lab.</p>
        <TextField label="Name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField
          label="Password"
          secret
          autoComplete="new-password"
          hint="At least 8 characters."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error ? <p className="error" role="alert">{error}</p> : null}
        <Button type="submit" loading={busy}>
          Make my account
        </Button>
        <p className="switch">
          Already have one? <Link to="/login">Log in</Link>
        </p>
      </form>
    </section>
  );
}
