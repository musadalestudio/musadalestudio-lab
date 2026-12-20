import { useEffect, useId, useRef, useState } from 'react';

import { QUESTION_TYPES, type QuestionType } from '../lib/formTypes';

/** Little drawn marks for each question type. */
export function TypeGlyph({ type }: { type: QuestionType }) {
  const d: Record<QuestionType, string> = {
    short: 'M4 14h10',
    paragraph: 'M4 8h16M4 12h16M4 16h10',
    choice: 'M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12 10.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3',
    checkbox: 'M6 6h12v12H6zM9 12l2 2 4-4',
    dropdown: 'M5 7h14v10H5zM9 11l3 3 3-3',
    scale: 'M4 12h16M6 9v6M12 9v6M18 9v6',
    date: 'M5 6h14v13H5zM5 10h14M9 4v4M15 4v4',
  };
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d={d[type]} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The question-type picker: a drawn menu instead of the browser's own dropdown. */
export function TypeMenu({ value, onChange }: { value: QuestionType; onChange: (t: QuestionType) => void }) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = QUESTION_TYPES.find((t) => t.value === value) ?? QUESTION_TYPES[0];

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  function openMenu() {
    setHi(QUESTION_TYPES.findIndex((t) => t.value === value));
    setOpen(true);
  }
  function pick(t: QuestionType) {
    onChange(t);
    setOpen(false);
  }

  return (
    <div className="type-menu" ref={wrap}>
      <button
        type="button"
        className="type-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            openMenu();
          } else if (open) {
            if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => (h + 1) % QUESTION_TYPES.length); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => (h - 1 + QUESTION_TYPES.length) % QUESTION_TYPES.length); }
            if (e.key === 'Enter') { e.preventDefault(); pick(QUESTION_TYPES[hi].value); }
            if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
          }
        }}>
        <TypeGlyph type={current.value} />
        <span>{current.label}</span>
        <svg className="chev" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <ul className="type-list" role="listbox" id={listId} aria-label="Question type">
          {QUESTION_TYPES.map((t, i) => (
            <li
              key={t.value}
              role="option"
              aria-selected={t.value === value}
              className={`${t.value === value ? 'selected' : ''}${i === hi ? ' hi' : ''}`}
              onMouseEnter={() => setHi(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(t.value)}>
              <TypeGlyph type={t.value} />
              {t.label}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
