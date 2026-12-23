import { useRef, useState } from 'react';

/** Ready-made colors to tap. */
const PRESETS = [
  '#f2b36f', '#45070b', '#d8eaef', '#0f7eb1',
  '#b21f2d', '#128eb4', '#fa5a25', '#8b655a',
  '#e5bba6', '#8f9077', '#a8485e', '#ddd98b',
];

/** Colors picked with "Any color" are kept here, so they're one tap away next time. */
const SAVED_KEY = 'lab-saved-colors';
function readSaved(): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(SAVED_KEY) || '[]');
    return Array.isArray(v) ? v.filter((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/.test(c)) : [];
  } catch {
    return [];
  }
}
function remember(color: string) {
  const next = [color, ...readSaved().filter((c) => c !== color)].slice(0, 8);
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
  } catch {
    // Private browsing can block this; the color is still set on the form.
  }
  return next;
}

type Props = { value: string | null; onChange: (color: string | null) => void };

/**
 * The form's color: it only changes the outlines of the form people fill in,
 * never fills. Null means the lab's dark grey.
 */
export function ColorPicker({ value, onChange }: Props) {
  const [saved, setSaved] = useState<string[]>(readSaved);
  const timer = useRef<number | undefined>(undefined);
  const current = value ?? '';

  const swatch = (c: string | null, label: string) => (
    <button
      key={c ?? 'default'}
      type="button"
      className={`swatch${(c ?? '') === current ? ' on' : ''}${c ? '' : ' default'}`}
      style={c ? { background: c } : undefined}
      aria-label={label}
      aria-pressed={(c ?? '') === current}
      title={label}
      onClick={() => onChange(c)}
    />
  );

  return (
    <div className="color-picker no-swipe">
      <p className="color-label">Form color</p>
      <div className="swatches" role="group" aria-label="Form color">
        {swatch(null, 'Dark grey (default)')}
        {PRESETS.map((c) => swatch(c, c))}
      </div>
      {saved.length ? (
        <>
          <p className="color-label">Your colors</p>
          <div className="swatches" role="group" aria-label="Your colors">
            {saved.map((c) => swatch(c, c))}
          </div>
        </>
      ) : null}
      <label className="btn btn-outline btn-sm any-color">
        <span className="swatch mini" style={{ background: value ?? 'var(--ink)' }} aria-hidden="true" />
        Any color
        <input
          type="color"
          value={value ?? '#2b2b2b'}
          onChange={(e) => {
            const c = e.target.value.toLowerCase();
            onChange(c);
            // Keep it in "Your colors" once they settle on it.
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setSaved(remember(c)), 800);
          }}
        />
      </label>
    </div>
  );
}
