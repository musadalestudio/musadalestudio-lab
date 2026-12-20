import { useId, useState, type InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  /** Hides what you type, with an eye button to show it (for passwords). */
  secret?: boolean;
};

/** A box drawn on paper: ink outline, rounded corners. Same as the app's inputs. */
export function TextField({ label, hint, secret, ...rest }: Props) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-box">
        <input id={id} type={secret && !shown ? 'password' : rest.type ?? 'text'} {...rest} />
        {secret ? (
          <button
            type="button"
            className="eye"
            aria-label={shown ? 'Hide password' : 'Show password'}
            onClick={() => setShown((v) => !v)}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
              <path
                d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              {shown ? (
                <circle cx="12" cy="12" r="3.2" fill="currentColor" />
              ) : (
                <path d="M4 20L20 4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              )}
            </svg>
          </button>
        ) : null}
      </div>
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}
