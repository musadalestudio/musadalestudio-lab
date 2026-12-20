import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';

import { Button } from '../../components/Button';
import { getForm, getPublishedForm, submitResponse } from '../../lib/forms';
import { isBlank, type Answer, type Answers, type LabForm, type Question } from '../../lib/formTypes';

/**
 * The page people fill in. `preview` is the owner's look at a draft:
 * same page, nothing saved. The public page has no studio branding, so a
 * survey never gives away who's asking.
 */
export function FillForm({ preview = false }: { preview?: boolean }) {
  const { id = '' } = useParams();
  const [form, setForm] = useState<LabForm | null>(null);
  const [missing, setMissing] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [fail, setFail] = useState<string | null>(null);

  useEffect(() => {
    (preview ? getForm(id) : getPublishedForm(id))
      .then((f) => (f ? setForm(f) : setMissing(true)))
      .catch(() => setMissing(true));
  }, [id, preview]);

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
      await submitResponse(form.id, clean);
      setSent(true);
    } catch {
      setFail('Oops, that one slipped through our fingers. Your answers are still here, try again.');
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

  if (missing) {
    return (
      <div className="fill-page">
        {back}
        <div className="q-card fill-card">
          <h1>This form isn’t open</h1>
          <p className="lead">It may have been closed or the link might be off. Check with whoever sent it.</p>
        </div>
      </div>
    );
  }
  if (!form) return <div className="fill-page loading"><span className="spinner" /></div>;

  if (sent) {
    return (
      <div className="fill-page">
        {back}
        <div className="q-card fill-card form-head">
          <h1>{form.title || 'Untitled form'}</h1>
          <p className="lead">{preview ? 'That’s how sending works. In preview, nothing was saved.' : 'Thank you! Your response has been recorded.'}</p>
          <Button
            variant="text"
            onClick={() => {
              setAnswers({});
              setSent(false);
            }}>
            Submit another response
          </Button>
        </div>
      </div>
    );
  }

  const anyRequired = form.questions.some((q) => q.required);
  return (
    <div className="fill-page">
      {back}
      <form className="fill-form" onSubmit={submit} noValidate>
        <section className="q-card fill-card form-head">
          <h1>{form.title || 'Untitled form'}</h1>
          {form.description ? <p className="lead pre">{form.description}</p> : null}
          {anyRequired ? <p className="req-note">* Required</p> : null}
        </section>
        {form.questions.map((q) => (
          <section key={q.id} id={`q-${q.id}`} className={`q-card fill-card${errors[q.id] ? ' has-error' : ''}`}>
            <p className="fill-q">
              {q.title || 'Untitled question'}
              {q.required ? <span className="req" aria-label="required"> *</span> : null}
            </p>
            {q.description ? <p className="hint pre">{q.description}</p> : null}
            <AnswerInput q={q} value={answers[q.id]} onChange={(a) => set(q.id, a)} />
            {errors[q.id] ? <p className="error">{errors[q.id]}</p> : null}
          </section>
        ))}
        {fail ? <p className="error" role="alert">{fail}</p> : null}
        <div className="fill-actions">
          <Button type="submit" loading={sending}>
            Submit
          </Button>
          <Button type="button" variant="text" onClick={() => { setAnswers({}); setErrors({}); }}>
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
      return <input className="fill-input" aria-label={q.title} placeholder="Your answer" value={text} onChange={(e) => onChange(e.target.value)} />;
    case 'paragraph':
      return <textarea className="fill-input" aria-label={q.title} placeholder="Your answer" rows={3} value={text} onChange={(e) => onChange(e.target.value)} />;
    case 'date':
      return <input className="fill-input date" type="date" aria-label={q.title} value={text} onChange={(e) => onChange(e.target.value)} />;
    case 'dropdown':
      return (
        <select className="fill-input" aria-label={q.title} value={text} onChange={(e) => onChange(e.target.value)}>
          <option value="">Choose</option>
          {q.options.map((o, i) => (
            <option key={i} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    case 'choice':
      return (
        <div className="choices" role="radiogroup" aria-label={q.title}>
          {q.options.map((o, i) => (
            <label key={i} className="choice">
              <input type="radio" name={name} checked={text === o} onChange={() => onChange(o)} />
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
            <label key={i} className="choice">
              <input
                type="checkbox"
                checked={list.includes(o)}
                onChange={(e) => onChange(e.target.checked ? [...list, o] : list.filter((x) => x !== o))}
              />
              <span>{o}</span>
            </label>
          ))}
        </div>
      );
    case 'scale': {
      const nums = Array.from({ length: q.scale.max - q.scale.min + 1 }, (_, i) => String(q.scale.min + i));
      return (
        <div className="scale" role="radiogroup" aria-label={q.title}>
          {q.scale.minLabel ? <span className="scale-label">{q.scale.minLabel}</span> : null}
          <div className="scale-nums">
            {nums.map((n) => (
              <label key={n} className="scale-n">
                <span>{n}</span>
                <input type="radio" name={name} checked={text === n} onChange={() => onChange(n)} />
              </label>
            ))}
          </div>
          {q.scale.maxLabel ? <span className="scale-label">{q.scale.maxLabel}</span> : null}
        </div>
      );
    }
  }
}
