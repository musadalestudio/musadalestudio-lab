import { Icon, IconButton } from '../../components/Icon';
import { hasOptions, QUESTION_TYPES, type Question, type QuestionType } from '../../lib/formTypes';

type Props = {
  q: Question;
  index: number;
  count: number;
  onChange: (q: Question) => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

/** One question card in the editor, like a Google Forms question. */
export function QuestionEditor({ q, index, count, onChange, onMove, onDuplicate, onDelete }: Props) {
  const set = (patch: Partial<Question>) => onChange({ ...q, ...patch });
  const setOption = (i: number, v: string) => set({ options: q.options.map((o, j) => (j === i ? v : o)) });

  function changeType(type: QuestionType) {
    set({ type, options: q.options.length ? q.options : ['Option 1'] });
  }

  return (
    <section className="card q-card" aria-label={`Question ${index + 1}`}>
      <div className="q-top">
        <textarea
          className="q-title"
          rows={1}
          placeholder="Question"
          aria-label="Question"
          value={q.title}
          onChange={(e) => set({ title: e.target.value })}
        />
        <select className="q-type" aria-label="Question type" value={q.type} onChange={(e) => changeType(e.target.value as QuestionType)}>
          {QUESTION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <input
        className="q-desc"
        placeholder="Description (optional)"
        aria-label="Question description"
        value={q.description}
        onChange={(e) => set({ description: e.target.value })}
      />

      <div className="q-body">
        {q.type === 'short' ? <div className="fake-input">Short answer text</div> : null}
        {q.type === 'paragraph' ? <div className="fake-input tall">Long answer text</div> : null}
        {q.type === 'date' ? <div className="fake-input">Day, month, year</div> : null}

        {hasOptions(q.type) ? (
          <ul className="opt-list">
            {q.options.map((o, i) => (
              <li key={i} className="opt-row">
                <span className={`opt-mark ${q.type}`} aria-hidden="true">
                  {q.type === 'dropdown' ? `${i + 1}.` : ''}
                </span>
                <input
                  aria-label={`Option ${i + 1}`}
                  value={o}
                  onChange={(e) => setOption(i, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      set({ options: [...q.options.slice(0, i + 1), '', ...q.options.slice(i + 1)] });
                    }
                  }}
                />
                {q.options.length > 1 ? (
                  <button
                    type="button"
                    className="icon-btn ghost"
                    aria-label={`Remove option ${i + 1}`}
                    onClick={() => set({ options: q.options.filter((_, j) => j !== i) })}>
                    <Icon name="close" size={18} />
                  </button>
                ) : null}
              </li>
            ))}
            <li className="opt-row">
              <span className={`opt-mark ${q.type}`} aria-hidden="true">
                {q.type === 'dropdown' ? `${q.options.length + 1}.` : ''}
              </span>
              <button
                type="button"
                className="add-option"
                onClick={() => set({ options: [...q.options, `Option ${q.options.length + 1}`] })}>
                Add option
              </button>
            </li>
          </ul>
        ) : null}

        {q.type === 'scale' ? (
          <div className="scale-edit">
            <div className="scale-range">
              <select
                aria-label="Scale starts at"
                value={q.scale.min}
                onChange={(e) => set({ scale: { ...q.scale, min: Number(e.target.value) as 0 | 1 } })}>
                <option value={0}>0</option>
                <option value={1}>1</option>
              </select>
              <span>to</span>
              <select
                aria-label="Scale ends at"
                value={q.scale.max}
                onChange={(e) => set({ scale: { ...q.scale, max: Number(e.target.value) } })}>
                {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <label>
              <span>{q.scale.min}</span>
              <input
                placeholder="Label (optional)"
                value={q.scale.minLabel}
                onChange={(e) => set({ scale: { ...q.scale, minLabel: e.target.value } })}
              />
            </label>
            <label>
              <span>{q.scale.max}</span>
              <input
                placeholder="Label (optional)"
                value={q.scale.maxLabel}
                onChange={(e) => set({ scale: { ...q.scale, maxLabel: e.target.value } })}
              />
            </label>
          </div>
        ) : null}
      </div>

      <div className="q-foot">
        <IconButton name="up" label="Move up" onClick={() => onMove(-1)} disabled={index === 0} />
        <IconButton name="down" label="Move down" onClick={() => onMove(1)} disabled={index === count - 1} />
        <IconButton name="copy" label="Duplicate question" onClick={onDuplicate} />
        <IconButton name="trash" label="Delete question" onClick={onDelete} />
        <span className="divider" aria-hidden="true" />
        <label className="switch-toggle">
          <span>Required</span>
          <input type="checkbox" role="switch" checked={q.required} onChange={(e) => set({ required: e.target.checked })} />
          <span className="track" aria-hidden="true" />
        </label>
      </div>
    </section>
  );
}
