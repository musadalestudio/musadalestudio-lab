import { AutoTextarea } from '../../components/AutoTextarea';
import { Icon, IconButton } from '../../components/Icon';
import { TypeGlyph, TypeMenu } from '../../components/TypeMenu';
import { hasOptions, QUESTION_TYPES, type Question, type QuestionType } from '../../lib/formTypes';

type Props = {
  q: Question;
  index: number;
  count: number;
  active: boolean;
  onActivate: () => void;
  onChange: (q: Question) => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

/**
 * One question. Like Google Forms, only the question you're on shows its
 * editing controls; the others show a quiet summary you can click to edit.
 */
export function QuestionEditor(props: Props) {
  const { q, index, active, onActivate } = props;
  return (
    <section
      className={`q-card${active ? ' active' : ''}`}
      aria-label={`Question ${index + 1}`}
      onClick={() => !active && onActivate()}
      onFocusCapture={() => !active && onActivate()}>
      {active ? <Editing {...props} /> : <Summary q={q} />}
    </section>
  );
}

function Summary({ q }: { q: Question }) {
  const type = QUESTION_TYPES.find((t) => t.value === q.type)?.label;
  return (
    <button type="button" className="q-summary" aria-label={`Edit question: ${q.title || 'Untitled question'}`}>
      <span className="q-summary-title">
        <span className={q.title ? '' : 'muted'}>{q.title || 'Untitled question'}</span>
        {q.required ? <span className="req"> *</span> : null}
      </span>
      {hasOptions(q.type) ? (
        <span className="q-summary-opts">
          {q.options.map((o, i) => (
            <span key={i} className="q-summary-opt">
              <span className={`opt-mark t-${q.type}`} aria-hidden="true">{q.type === 'dropdown' ? `${i + 1}.` : ''}</span>
              {o || <span className="muted">Empty option</span>}
            </span>
          ))}
        </span>
      ) : q.type === 'scale' ? (
        <span className="q-summary-scale">
          {q.scale.minLabel ? <span>{q.scale.minLabel}</span> : null}
          {Array.from({ length: q.scale.max - q.scale.min + 1 }, (_, i) => (
            <span key={i} className="dot">{q.scale.min + i}</span>
          ))}
          {q.scale.maxLabel ? <span>{q.scale.maxLabel}</span> : null}
        </span>
      ) : (
        <span className="fake-input">{q.type === 'paragraph' ? 'Long answer text' : q.type === 'date' ? 'Day, month, year' : 'Short answer text'}</span>
      )}
      <span className="q-summary-type">
        <TypeGlyph type={q.type} /> {type}
      </span>
    </button>
  );
}

function Editing({ q, index, count, onChange, onMove, onDuplicate, onDelete }: Props) {
  const set = (patch: Partial<Question>) => onChange({ ...q, ...patch });
  const setOption = (i: number, v: string) => set({ options: q.options.map((o, j) => (j === i ? v : o)) });
  const changeType = (type: QuestionType) => set({ type, options: q.options.length ? q.options : ['Option 1'] });

  return (
    <>
      <div className="q-top">
        <AutoTextarea
          className="q-title"
          placeholder="Question"
          aria-label="Question"
          value={q.title}
          autoFocus={!q.title}
          onChange={(e) => set({ title: e.target.value })}
        />
        <TypeMenu value={q.type} onChange={changeType} />
      </div>
      <AutoTextarea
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
                <span className={`opt-mark t-${q.type}`} aria-hidden="true">{q.type === 'dropdown' ? `${i + 1}.` : ''}</span>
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
              <span className={`opt-mark t-${q.type}`} aria-hidden="true">{q.type === 'dropdown' ? `${q.options.length + 1}.` : ''}</span>
              <button type="button" className="add-option" onClick={() => set({ options: [...q.options, `Option ${q.options.length + 1}`] })}>
                Add option
              </button>
            </li>
          </ul>
        ) : null}

        {q.type === 'scale' ? (
          <div className="scale-edit">
            <div className="scale-range">
              <ScaleSelect label="Scale starts at" value={q.scale.min} values={[0, 1]} onChange={(n) => set({ scale: { ...q.scale, min: n as 0 | 1 } })} />
              <span>to</span>
              <ScaleSelect label="Scale ends at" value={q.scale.max} values={[2, 3, 4, 5, 6, 7, 8, 9, 10]} onChange={(n) => set({ scale: { ...q.scale, max: n } })} />
            </div>
            <label>
              <span>{q.scale.min}</span>
              <input placeholder="Label (optional)" value={q.scale.minLabel} onChange={(e) => set({ scale: { ...q.scale, minLabel: e.target.value } })} />
            </label>
            <label>
              <span>{q.scale.max}</span>
              <input placeholder="Label (optional)" value={q.scale.maxLabel} onChange={(e) => set({ scale: { ...q.scale, maxLabel: e.target.value } })} />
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
    </>
  );
}

/** A row of number pills for the scale ends, instead of a browser dropdown. */
function ScaleSelect({ label, value, values, onChange }: { label: string; value: number; values: number[]; onChange: (n: number) => void }) {
  return (
    <div className="num-pills" role="radiogroup" aria-label={label}>
      {values.map((n) => (
        <button key={n} type="button" role="radio" aria-checked={n === value} className={n === value ? 'on' : ''} onClick={() => onChange(n)}>
          {n}
        </button>
      ))}
    </div>
  );
}
