import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { AutoTextarea } from '../../components/AutoTextarea';
import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Icon } from '../../components/Icon';
import { ColorPicker } from '../../components/ColorPicker';
import { PillTabs } from '../../components/PillTabs';
import { useSwipeTabs } from '../../lib/useSwipeTabs';
import { deleteForm, getForm, saveForm, setStatus } from '../../lib/forms';
import { newId, newQuestion, type LabForm, type Question } from '../../lib/formTypes';
import { FormResponses } from './FormResponses';
import { QuestionEditor } from './QuestionEditor';
import { SharePanel } from './SharePanel';

type View = 'questions' | 'responses' | 'share';
const VIEWS: { value: View; label: string }[] = [
  { value: 'questions', label: 'Questions' },
  { value: 'responses', label: 'Responses' },
  { value: 'share', label: 'Share' },
];

type SaveState = 'saved' | 'saving' | 'unsaved' | 'error';

/** Build a form: title, description, questions. Changes save by themselves. */
export function FormEditor() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState<LabForm | null>(null);
  const [missing, setMissing] = useState(false);
  const [params] = useSearchParams();
  const [view, setView] = useState<View>(() => {
    const v = params.get('view');
    return v === 'responses' || v === 'share' ? v : 'questions';
  });
  const swipe = useSwipeTabs(VIEWS.map((v) => v.value), view, setView);
  const [save, setSave] = useState<SaveState>('saved');
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Which card is being edited: 'head' (title and description) or a question id.
  const [activeId, setActiveId] = useState<string>('head');
  const pending = useRef<LabForm | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    getForm(id)
      .then((f) => (f ? setForm(f) : setMissing(true)))
      .catch(() => setMissing(true));
  }, [id]);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    const f = pending.current;
    if (!f) return;
    pending.current = null;
    setSave('saving');
    try {
      await saveForm(f);
      setSave(pending.current ? 'unsaved' : 'saved');
    } catch {
      pending.current = pending.current ?? f;
      setSave('error');
    }
  }, []);

  // Save any last changes when leaving the page.
  useEffect(() => () => void flush(), [flush]);

  function update(next: LabForm) {
    setForm(next);
    pending.current = next;
    setSave('unsaved');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 700);
  }

  if (missing) {
    return (
      <section className="tab-page">
        <div className="card empty">
          <h1>Form not found</h1>
          <p className="lead">It may have been deleted, or it belongs to someone else.</p>
          <Link to="/" className="btn btn-outline">
            Back to the lab
          </Link>
        </div>
      </section>
    );
  }
  if (!form) {
    return (
      <div className="loading">
        <span className="spinner" />
      </div>
    );
  }

  const qs = form.questions;
  const setQuestions = (questions: Question[]) => update({ ...form, questions });
  const published = form.status === 'published';

  async function togglePublish() {
    if (!form) return;
    setNote(null);
    if (!published) {
      if (qs.length === 0) return setNote('Add at least one question before you publish.');
      const blank = qs.findIndex((q) => !q.title.trim());
      if (blank >= 0) return setNote(`Question ${blank + 1} needs a question first.`);
    }
    setBusy(true);
    try {
      await flush();
      const next = published ? 'draft' : 'published';
      await setStatus(form.id, next);
      setForm({ ...form, status: next });
      // Just published: show the link and who can fill it in.
      if (next === 'published') setView('share');
    } catch {
      setNote('Oops, that one slipped through our fingers. Try again?');
    }
    setBusy(false);
  }

  async function onDelete() {
    if (!form) return;
    setBusy(true);
    try {
      pending.current = null;
      await deleteForm(form.id);
      navigate('/', { replace: true });
    } catch {
      setNote('Couldn’t delete the form. Try again?');
      setBusy(false);
      setConfirmDelete(false);
    }
  }

  return (
    <section className="editor" style={form.color ? ({ '--form-color': form.color } as CSSProperties) : undefined} {...swipe}>
      <div className="editor-bar">
        <div className="editor-name">
          <strong>{form.title.trim() || 'Untitled form'}</strong>
          <span className={`chip ${form.status}`}>{published ? 'Published' : 'Draft'}</span>
        </div>
        <span className="save-state" aria-live="polite">
          {save === 'saving' ? 'Saving…' : save === 'unsaved' ? 'Unsaved changes' : save === 'error' ? 'Couldn’t save. Retrying when you type.' : 'All changes saved'}
        </span>
        <div className="editor-actions">
          <Button variant="outline" className="btn-sm" onClick={async () => { await flush(); navigate(`/forms/${form.id}/preview`); }}>
            Preview
          </Button>
          <Button className="btn-sm" onClick={togglePublish} loading={busy && !confirmDelete}>
            {published ? 'Unpublish' : 'Publish'}
          </Button>
          <button type="button" className="icon-btn danger" aria-label="Delete form" title="Delete form" onClick={() => setConfirmDelete(true)}>
            <Icon name="trash" />
          </button>
        </div>
      </div>

      {note ? (
        <p className="error editor-note" role="alert">
          {note}
        </p>
      ) : null}

      <PillTabs label="Form sections" tabs={VIEWS} value={view} onChange={setView} className="editor-tabs" />

      {view === 'questions' ? (
        <div className="editor-body">
          <section className={`form-head q-card${activeId === 'head' ? ' active' : ''}`} onFocusCapture={() => setActiveId('head')} onClick={() => setActiveId('head')}>
            <AutoTextarea
              className="form-title"
              aria-label="Form title"
              placeholder="Untitled form"
              value={form.title}
              onChange={(e) => update({ ...form, title: e.target.value })}
            />
            <AutoTextarea
              className="form-desc"
              aria-label="Form description"
              placeholder="Form description"
              value={form.description}
              onChange={(e) => update({ ...form, description: e.target.value })}
            />
            {activeId === 'head' ? <ColorPicker value={form.color} onChange={(color) => update({ ...form, color })} /> : null}
          </section>

          {qs.map((q, i) => (
            <QuestionEditor
              key={q.id}
              q={q}
              index={i}
              count={qs.length}
              active={activeId === q.id}
              onActivate={() => setActiveId(q.id)}
              onChange={(next) => setQuestions(qs.map((x) => (x.id === q.id ? next : x)))}
              onMove={(dir) => {
                const j = i + dir;
                if (j < 0 || j >= qs.length) return;
                const copy = [...qs];
                [copy[i], copy[j]] = [copy[j], copy[i]];
                setQuestions(copy);
              }}
              onDuplicate={() => {
                const copy = { ...q, id: newId() };
                setQuestions([...qs.slice(0, i + 1), copy, ...qs.slice(i + 1)]);
                setActiveId(copy.id);
              }}
              onDelete={() => {
                setQuestions(qs.filter((x) => x.id !== q.id));
                setActiveId(qs[i - 1]?.id ?? qs[i + 1]?.id ?? 'head');
              }}
            />
          ))}

          <button
            type="button"
            className="add-question"
            onClick={() => {
              const q = newQuestion();
              setQuestions([...qs, q]);
              setActiveId(q.id);
            }}>
            <span aria-hidden="true">+</span> Add question
          </button>
        </div>
      ) : view === 'responses' ? (
        <FormResponses form={form} />
      ) : (
        <SharePanel
          form={form}
          onChange={(patch) => update({ ...form, ...patch })}
          saveNow={flush}
          beforeOpen={() => void flush()}
        />
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this form?"
        body="The form and all its responses will be gone for good."
        confirmLabel="Delete form"
        busy={busy}
        onConfirm={onDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </section>
  );
}
