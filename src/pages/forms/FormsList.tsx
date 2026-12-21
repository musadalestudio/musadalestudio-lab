import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from '../../components/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Icon } from '../../components/Icon';
import { useAuth } from '../../lib/auth';
import { createForm, deleteForm, listForms } from '../../lib/forms';
import type { LabForm } from '../../lib/formTypes';

/** The Forms tab: every form you've made, plus "New form". */
export function FormsList() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [forms, setForms] = useState<LabForm[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<LabForm | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!session) return;
    listForms(session.user.id)
      .then(setForms)
      .catch(() => setError('Oops, the forms slipped through our fingers. Try refreshing?'));
  }, [session]);

  async function onCreate() {
    setCreating(true);
    try {
      const f = await createForm();
      navigate(`/forms/${f.id}`);
    } catch {
      setError('Couldn’t make a new form just now. Try again?');
      setCreating(false);
    }
  }

  async function onDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteForm(toDelete.id);
      setForms((fs) => fs?.filter((f) => f.id !== toDelete.id) ?? null);
      setToDelete(null);
    } catch {
      setError('Couldn’t delete that form. Try again?');
    }
    setDeleting(false);
  }

  return (
    <div className="forms-list">
      <div className="list-head">
        <div>
          <h2>Forms</h2>
          <p className="lead">Surveys and sign-ups for the studio. Drafts stay private until you publish.</p>
        </div>
        <Button onClick={onCreate} loading={creating}>
          New form
        </Button>
      </div>

      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}

      {forms === null && !error ? (
        <div className="loading">
          <span className="spinner" />
        </div>
      ) : null}

      {forms?.length === 0 ? (
        <div className="card empty">
          <p className="lead">No forms yet. Make your first one and it’ll show up here.</p>
        </div>
      ) : null}

      <ul className="form-cards">
        {forms?.map((f) => (
          <li key={f.id} className="form-card">
            <button className="form-card-main" onClick={() => navigate(`/forms/${f.id}`)}>
              <span className={`chip ${f.status}`}>{f.status === 'published' ? 'Published' : 'Draft'}</span>
              <span className="form-card-title">{f.title.trim() || 'Untitled form'}</span>
              <span className="form-card-meta">
                {f.questions.length} {f.questions.length === 1 ? 'question' : 'questions'} · {f.response_count ?? 0}{' '}
                {f.response_count === 1 ? 'response' : 'responses'}
                {f.updated_at ? ` · edited ${when(f.updated_at)}` : ''}
              </span>
            </button>
            <div className="form-card-actions">
              <Button variant="outline" className="btn-sm" onClick={() => navigate(`/forms/${f.id}`)}>
                Edit
              </Button>
              <button
                type="button"
                className="icon-btn danger"
                aria-label={`Delete ${f.title.trim() || 'Untitled form'}`}
                title="Delete form"
                onClick={() => setToDelete(f)}>
                <Icon name="trash" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this form?"
        body={`“${toDelete?.title.trim() || 'Untitled form'}” and all its responses will be gone for good.`}
        confirmLabel="Delete form"
        busy={deleting}
        onConfirm={onDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

function when(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const same = d.toDateString() === today.toDateString();
  return same
    ? `today, ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
    : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}
