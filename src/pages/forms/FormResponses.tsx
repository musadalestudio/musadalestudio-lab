import { useEffect, useState } from "react";

import { ConfirmDialog } from "../../components/ConfirmDialog";
import { Icon, IconButton } from "../../components/Icon";
import { deleteResponse, listResponses } from "../../lib/forms";
import type { FormResponse, LabForm } from "../../lib/formTypes";

/** The Responses view: how many came in, as a list. Tap one to see its answers. */
export function FormResponses({ form }: { form: LabForm }) {
  const [items, setItems] = useState<FormResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<FormResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (rid: string) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(rid)) next.delete(rid);
      else next.add(rid);
      return next;
    });

  useEffect(() => {
    listResponses(form.id)
      .then(setItems)
      .catch(() => setError("Couldn’t load responses. Try refreshing?"));
  }, [form.id]);

  async function onDelete() {
    if (!toDelete) return;
    setBusy(true);
    try {
      await deleteResponse(toDelete.id);
      setItems((xs) => xs?.filter((x) => x.id !== toDelete.id) ?? null);
      setToDelete(null);
    } catch {
      setError("Couldn’t delete that response. Try again?");
    }
    setBusy(false);
  }

  if (error)
    return (
      <p className="error" role="alert">
        {error}
      </p>
    );
  if (!items)
    return (
      <div className="loading">
        <span className="spinner" />
      </div>
    );

  return (
    <div className="editor-body">
      <section className="q-card form-head">
        <h2>
          {items.length} {items.length === 1 ? "response" : "responses"}
        </h2>
        {items.length === 0 ? (
          <p className="lead">
            {form.status === "published"
              ? "Nothing yet. Share the link and answers will show up here."
              : "Publish the form to start collecting responses."}
          </p>
        ) : null}
      </section>

      {items.map((r, n) => {
        const isOpen = open.has(r.id);
        return (
          <section
            key={r.id}
            className={`q-card response${isOpen ? " open" : ""}`}
          >
            <div className="response-head">
              <button
                type="button"
                className="response-toggle"
                aria-expanded={isOpen}
                onClick={() => toggle(r.id)}
              >
                <strong>Response {items.length - n}</strong>
                {r.respondent_email ? (
                  <span className="email-chip plain">{r.respondent_email}</span>
                ) : null}
                <span className="form-card-meta">
                  {new Date(r.created_at).toLocaleString([], {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
                <span className="chev" aria-hidden="true">
                  <Icon name="chevron" size={18} />
                </span>
              </button>
              <IconButton
                name="trash"
                label="Delete response"
                onClick={() => setToDelete(r)}
              />
            </div>
            {isOpen ? (
              <dl>
                {form.questions.map((q) => {
                  const a = r.answers[q.id];
                  const text = Array.isArray(a) ? a.join(", ") : a;
                  return (
                    <div key={q.id} className="qa">
                      <dt>{q.title || "Untitled question"}</dt>
                      <dd className={text ? "" : "muted"}>
                        {text || "No answer"}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            ) : null}
          </section>
        );
      })}

      <ConfirmDialog
        open={!!toDelete}
        title="Delete this response?"
        body="It will be gone for good."
        confirmLabel="Delete response"
        busy={busy}
        onConfirm={onDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
