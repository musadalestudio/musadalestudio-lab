import { useEffect, useState, type FormEvent, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';

import { AutoTextarea } from '../../components/AutoTextarea';
import { Button } from '../../components/Button';
import { Select } from '../../components/Select';
import { useAuth } from '../../lib/auth';
import {
  AlreadyAnswered,
  answeredHere,
  forgetFormAccess,
  getForm,
  openForm,
  rememberAnswered,
  requestFormAccess,
  submitForm,
} from '../../lib/forms';
import { ANSWER_TAG, isBlank, isEmail, type Answer, type Answers, type OpenState, type PublicForm, type Question } from '../../lib/formTypes';

/**
 * The page people fill in. It shows the form and nothing else: no lab header,
 * no studio name, no links back. `preview` is the owner's look at a draft
 * (same page, nothing saved).
 */
export function FillForm({ preview = false }: { preview?: boolean }) {
  const { id = '', slug = '' } = useParams();
  const { session } = useAuth();
  const [state, setState] = useState<OpenState | 'loading'>('loading');
  const [form, setForm] = useState<PublicForm | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [fail, setFail] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const who = session?.user.id ?? '';

  useEffect(() => {
    const load = preview
      ? getForm(id).then((f) => (f ? { state: 'open' as const, form: f } : { state: 'closed' as const }))
      : openForm(slug);
    load
      .then((r) => {
        setForm(r.form ?? null);
        // One response per person. Forms open to anyone: this device already sent one.
        // (Invite-only forms are checked by email in the database.)
        const sentHere = !preview && r.state === 'open' && r.form?.access !== 'restricted' && answeredHere(slug);
        setState(sentHere ? 'answered' : r.state);
      })
      .catch(() => setState('closed'));
  }, [id, slug, preview, who, reload]);

  // The browser tab shows the form's own title, never the lab's.
  useEffect(() => {
    document.title = form?.title?.trim() || 'Form';
  }, [form]);

  const set = (qid: string, a: Answer) => {
    setAnswers((s) => ({ ...s, [qid]: a }));
    setErrors((e) => ({ ...e, [qid]: '' }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    const errs: Record<string, string> = {};
    for (const q of form.questions) if (q.required && isBlank(answers[q.id])) errs[q.id] = 'This is a required question';
    setErrors(errs);
    const first = form.questions.find((q) => errs[q.id]);
    if (first) {
      document.getElementById(`q-${first.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (preview) return setSent(true);
    setSending(true);
    setFail(null);
    try {
      // Only keep answers to questions that are on the form.
      const clean: Answers = {};
      for (const q of form.questions) if (!isBlank(answers[q.id])) clean[q.id] = answers[q.id];
      await submitForm(form.slug, clean);
      if (form.access !== 'restricted') rememberAnswered(form.slug);
      setSent(true);
    } catch (err) {
      if (err instanceof AlreadyAnswered) {
        setState('answered');
      } else {
        const known = err instanceof Error && /right now|too long/.test(err.message) ? err.message : null;
        setFail(known ?? 'Oops, that one slipped through our fingers. Your answers are still here, try again.');
      }
    }
    setSending(false);
  }

  const back = preview ? (
    <div className="preview-bar">
      <span>Preview: answers here aren’t saved.</span>
      <Link to={`/forms/${id}`} className="btn btn-outline btn-sm">
        Back to editor
      </Link>
    </div>
  ) : null;

  // The form's own outline color, if it has one.
  const tint = form?.color ? ({ '--form-color': form.color } as CSSProperties) : undefined;

  if (state === 'loading') return <div className="fill-page loading"><span className="spinner" /></div>;

  if (state === 'sign_in' || state === 'not_allowed') {
    return (
      <div className="fill-page" style={tint}>
        {back}
        <EmailGate notAllowed={state === 'not_allowed'} onVerified={() => setReload((n) => n + 1)} />
      </div>
    );
  }

  if (state === 'answered') {
    return (
      <div className="fill-page" style={tint}>
        {back}
        <div className="fill-done">
          {form?.title ? <p className="eyebrow">{form.title}</p> : null}
          <h1>You’ve already answered this</h1>
          <p className="lead">Thanks! Each person can send one response, and yours is in.</p>
        </div>
      </div>
    );
  }

  if (state === 'closed' || !form) {
    return (
      <div className="fill-page" style={tint}>
        {back}
        <div className="fill-done">
          <h1>This form isn’t open</h1>
          <p className="lead">It may have been closed, or the link might be off. Check with whoever sent it.</p>
        </div>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="fill-page" style={tint}>
        {back}
        <div className="fill-done">
          <svg className="done-mark" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" strokeWidth="3" />
            <path d="M20 33l8 8 16-18" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p className="eyebrow">{form.title || 'Untitled form'}</p>
          <h1>{preview ? 'That’s how sending looks' : 'Thank you!'}</h1>
          <p className="lead">{preview ? 'In preview, nothing was saved.' : 'Your response has been recorded.'}</p>
          {preview ? (
            <Button
              variant="text"
              onClick={() => {
                setAnswers({});
                setSent(false);
              }}>
              Try it again
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  const anyRequired = form.questions.some((q) => q.required);
  return (
    <div className="fill-page" style={tint}>
      {back}
      <form className="fill-form" onSubmit={submit} noValidate>
        <header className="fill-head">
          <h1>{form.title || 'Untitled form'}</h1>
          {form.description ? <p className="lead pre">{form.description}</p> : null}
          {anyRequired ? <p className="req-note"><span className="req">*</span> means the question needs an answer</p> : null}
        </header>
        {form.questions.map((q, i) => (
          <section key={q.id} id={`q-${q.id}`} className={`fill-q-card${errors[q.id] ? ' has-error' : ''}${isBlank(answers[q.id]) ? '' : ' answered'}`}>
            <div className="fill-q-top">
              <p className="fill-num">Question {i + 1} of {form.questions.length}</p>
              <span className="q-tag">{ANSWER_TAG[q.type]}</span>
            </div>
            <p className="fill-q">
              {q.title || 'Untitled question'}
              {q.required ? <span className="req" aria-label="required"> *</span> : null}
            </p>
            {q.description ? <p className="hint pre">{q.description}</p> : null}
            <AnswerInput q={q} value={answers[q.id]} onChange={(a) => set(q.id, a)} />
            {errors[q.id] ? <p className="error field-error">{errors[q.id]}</p> : null}
          </section>
        ))}
        {fail ? <p className="error" role="alert">{fail}</p> : null}
        <div className="fill-actions">
          <Button type="submit" loading={sending} className="submit-btn">
            Submit
          </Button>
          <Button type="button" variant="outline" onClick={() => { setAnswers({}); setErrors({}); }}>
            Clear form
          </Button>
        </div>
      </form>
    </div>
  );
}

function AnswerInput({ q, value, onChange }: { q: Question; value: Answer | undefined; onChange: (a: Answer) => void }) {
  const text = typeof value === 'string' ? value : '';
  const list = Array.isArray(value) ? value : [];
  const name = `a-${q.id}`;
  switch (q.type) {
    case 'short':
      return <input className="fill-input" aria-label={q.title} placeholder="Your answer" maxLength={500} value={text} onChange={(e) => onChange(e.target.value)} />;
    case 'paragraph':
      return (
        <AutoTextarea className="fill-input" aria-label={q.title} placeholder="Your answer" maxLength={5000} value={text} onChange={(e) => onChange(e.target.value)} />
      );
    case 'date':
      return <input className="fill-input date" type="date" aria-label={q.title} value={text} onChange={(e) => onChange(e.target.value)} />;
    case 'dropdown':
      return <Select label={q.title || 'Choose an answer'} value={text} options={q.options} onChange={onChange} />;
    case 'choice':
      return (
        <div className="choices" role="radiogroup" aria-label={q.title}>
          {q.options.map((o, i) => (
            <label key={i} className={`choice${text === o ? ' on' : ''}`}>
              <input type="radio" name={name} checked={text === o} onChange={() => onChange(o)} />
              <span className="mark radio" aria-hidden="true" />
              <span>{o}</span>
            </label>
          ))}
          {text && !q.required ? (
            <button type="button" className="btn btn-text clear-choice" onClick={() => onChange('')}>
              Clear selection
            </button>
          ) : null}
        </div>
      );
    case 'checkbox':
      return (
        <div className="choices" role="group" aria-label={q.title}>
          {q.options.map((o, i) => (
            <label key={i} className={`choice${list.includes(o) ? ' on' : ''}`}>
              <input
                type="checkbox"
                checked={list.includes(o)}
                onChange={(e) => onChange(e.target.checked ? [...list, o] : list.filter((x) => x !== o))}
              />
              <span className="mark box" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <span>{o}</span>
            </label>
          ))}
        </div>
      );
    case 'scale': {
      const nums = Array.from({ length: q.scale.max - q.scale.min + 1 }, (_, i) => String(q.scale.min + i));
      return (
        <div className="scale">
          <div className="scale-pills" role="radiogroup" aria-label={q.title}>
            {nums.map((n) => (
              <label key={n} className={`scale-pill${text === n ? ' on' : ''}`}>
                <input type="radio" name={name} checked={text === n} onChange={() => onChange(n)} />
                <span>{n}</span>
              </label>
            ))}
          </div>
          {q.scale.minLabel || q.scale.maxLabel ? (
            <div className="scale-ends">
              <span>{q.scale.minLabel}</span>
              <span>{q.scale.maxLabel}</span>
            </div>
          ) : null}
        </div>
      );
    }
  }
}

/**
 * For forms limited to added emails: the person confirms their email with a
 * link we send them, then comes back to the form. Plain and neutral, no lab.
 */
function EmailGate({ notAllowed, onVerified }: { notAllowed: boolean; onVerified: () => void }) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!isEmail(email)) return setError('That email looks a little off. Mind checking it?');
    setBusy(true);
    setError(null);
    try {
      const res = await requestFormAccess(email);
      if (res.verified) onVerified();
      else setSentTo(email.trim());
    } catch {
      setError('Couldn’t send the link just now. Try again in a minute?');
    }
    setBusy(false);
  }

  if (notAllowed) {
    return (
      <div className="fill-done">
        <h1>This form is invite-only</h1>
        <p className="lead">The email you confirmed isn’t on the list for this form. If you were invited with another email, use that one.</p>
        <Button variant="outline" onClick={async () => { await forgetFormAccess(); onVerified(); }}>
          Use a different email
        </Button>
      </div>
    );
  }

  if (sentTo) {
    return (
      <div className="fill-done">
        <h1>Check your inbox</h1>
        <p className="lead">
          If <strong>{sentTo}</strong> is on the list for this form, we sent it a link. Open it on this device and the form will open.
        </p>
        <Button variant="text" onClick={() => setSentTo(null)}>
          Use a different email
        </Button>
      </div>
    );
  }

  return (
    <form className="fill-done gate" onSubmit={send} noValidate>
      <h1>This form is invite-only</h1>
      <p className="lead">Enter the email you were invited with. We’ll send you a link to open the form.</p>
      <input
        className="fill-input"
        type="email"
        autoComplete="email"
        aria-label="Your email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {error ? <p className="error" role="alert">{error}</p> : null}
      <Button type="submit" loading={busy}>
        Send me the link
      </Button>
    </form>
  );
}
