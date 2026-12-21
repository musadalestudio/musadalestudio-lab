import { useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';

import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { publicLink } from '../../lib/forms';
import { isEmail, type FormAccess, type LabForm } from '../../lib/formTypes';

type Props = {
  form: LabForm;
  onChange: (patch: Partial<Pick<LabForm, 'access' | 'allowed_emails'>>) => void;
  onPublish: () => void;
  publishing: boolean;
  beforeOpen: () => void;
};

const ACCESS: { value: FormAccess; title: string; hint: string }[] = [
  { value: 'anyone', title: 'Anyone with the link', hint: 'No sign-in needed. Good for open surveys.' },
  { value: 'restricted', title: 'Only people I add', hint: 'They confirm their email before the form opens.' },
];

/** The Share tab: the form's link, and who can fill it in. */
export function SharePanel({ form, onChange, onPublish, publishing, beforeOpen }: Props) {
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState('');
  const [bad, setBad] = useState<string | null>(null);
  const published = form.status === 'published';
  const link = publicLink(form.slug);
  const pretty = link.replace(/^https?:\/\//, '');

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setBad('Couldn’t copy. Select the link and copy it yourself.');
    }
  }

  /** Add one or more emails (typed, or pasted as a list). */
  function add(text: string) {
    const parts = text.split(/[\s,;]+/).map((p) => p.trim().toLowerCase()).filter(Boolean);
    if (!parts.length) return;
    const wrong = parts.filter((p) => !isEmail(p));
    const fresh = parts.filter((p) => isEmail(p) && !form.allowed_emails.includes(p));
    if (fresh.length) onChange({ allowed_emails: [...form.allowed_emails, ...fresh] });
    setBad(wrong.length ? `${wrong.join(', ')} ${wrong.length === 1 ? 'doesn’t look like an email' : 'don’t look like emails'}.` : null);
    setDraft(wrong.join(', '));
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',' || e.key === ' ') {
      e.preventDefault();
      add(draft);
    } else if (e.key === 'Backspace' && !draft && form.allowed_emails.length) {
      onChange({ allowed_emails: form.allowed_emails.slice(0, -1) });
    }
  }

  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData('text');
    if (/[\s,;]/.test(text.trim())) {
      e.preventDefault();
      add(text);
    }
  }

  return (
    <div className="editor-body">
      <section className="q-card share-card">
        <h2>Link</h2>
        {published ? (
          <>
            <div className="link-row">
              <span className="link-pill" title={link}>
                <Icon name="link" size={18} />
                <span className="link-text">{pretty}</span>
              </span>
              <div className="link-actions">
                <Button variant="outline" className="btn-sm" onClick={copy}>
                  {copied ? 'Copied' : 'Copy link'}
                </Button>
                <Link to={`/f/${form.slug}`} className="btn btn-outline btn-sm" onClick={beforeOpen}>
                  Open form
                </Link>
              </div>
            </div>
            <p className="hint">People who open it see only this form. Nothing of the lab.</p>
          </>
        ) : (
          <div className="link-row">
            <p className="lead">Publish the form to get its link.</p>
            <Button className="btn-sm" onClick={onPublish} loading={publishing}>
              Publish
            </Button>
          </div>
        )}
      </section>

      <section className="q-card share-card">
        <h2>Who can fill it in</h2>
        <div className="choices" role="radiogroup" aria-label="Who can fill it in">
          {ACCESS.map((a) => (
            <label key={a.value} className={`choice access${form.access === a.value ? ' on' : ''}`}>
              <input type="radio" name="access" checked={form.access === a.value} onChange={() => onChange({ access: a.value })} />
              <span className="mark radio" aria-hidden="true" />
              <span className="access-text">
                <span>{a.title}</span>
                <span className="hint">{a.hint}</span>
              </span>
            </label>
          ))}
        </div>

        {form.access === 'restricted' ? (
          <div className="emails">
            <label className="emails-label" htmlFor="emails-input">
              People who can fill it in{form.allowed_emails.length ? ` (${form.allowed_emails.length})` : ''}
            </label>
            <div className="emails-box">
              {form.allowed_emails.map((e) => (
                <span key={e} className="email-chip">
                  {e}
                  <button
                    type="button"
                    aria-label={`Remove ${e}`}
                    onClick={() => onChange({ allowed_emails: form.allowed_emails.filter((x) => x !== e) })}>
                    <Icon name="close" size={14} />
                  </button>
                </span>
              ))}
              <input
                id="emails-input"
                type="email"
                placeholder={form.allowed_emails.length ? 'Add another email' : 'Type or paste emails'}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKey}
                onPaste={onPaste}
                onBlur={() => draft.trim() && add(draft)}
              />
            </div>
            {bad ? <p className="error">{bad}</p> : <p className="hint">Press Enter after each email, or paste a list.</p>}
            {published && form.allowed_emails.length === 0 ? (
              <p className="error">Nobody can fill it in until you add at least one email.</p>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
