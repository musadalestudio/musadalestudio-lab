import { useEffect, useId, useRef, useState } from 'react';

type Props = {
  value: string;
  options: string[];
  placeholder?: string;
  label: string;
  onChange: (v: string) => void;
};

/** A drawn dropdown for people filling in a form, instead of the browser's own. */
export function Select({ value, options, placeholder = 'Choose', label, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  function openMenu() {
    setHi(Math.max(0, options.indexOf(value)));
    setOpen(true);
  }
  function pick(v: string) {
    onChange(v);
    setOpen(false);
  }

  return (
    <div className="select" ref={wrap}>
      <button
        type="button"
        className={`select-btn${value ? '' : ' empty'}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={label}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            openMenu();
          } else if (open) {
            if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => (h + 1) % options.length); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => (h - 1 + options.length) % options.length); }
            if (e.key === 'Enter') { e.preventDefault(); pick(options[hi]); }
            if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
          }
        }}>
        <span>{value || placeholder}</span>
        <svg className="chev" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <ul className="type-list select-list" role="listbox" id={listId} aria-label={label}>
          {value ? (
            <li role="option" aria-selected={false} className="clear" onMouseDown={(e) => e.preventDefault()} onClick={() => pick('')}>
              {placeholder}
            </li>
          ) : null}
          {options.map((o, i) => (
            <li
              key={i}
              role="option"
              aria-selected={o === value}
              className={`${o === value ? 'selected' : ''}${i === hi ? ' hi' : ''}`}
              onMouseEnter={() => setHi(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(o)}>
              {o}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
