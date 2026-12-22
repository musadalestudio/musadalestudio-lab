import { useEffect, useState, type FormEvent } from 'react';

import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { DOOR } from '../lib/door';
import { isEmail } from '../lib/formTypes';
import { inviteLabMember, listLabPeople, removeLabMember, type LabPerson } from '../lib/people';

/**
 * The People tab, for the owner account only: who can make a lab account.
 * Adding an email doesn't send anything. The person signs up at the lab's door
 * with that email, and only then gets in.
 */
export function People() {
  const [people, setPeople] = useState<LabPerson[] | null>(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [toRemove, setToRemove] = useState<LabPerson | null>(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    listLabPeople()
      .then(setPeople)
      .catch(() => setError('Couldn’t load the list. Try refreshing?'));
  }, []);

  async function add(e: FormEvent) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!isEmail(clean)) return setError('That email looks a little off. Mind checking it?');
    setAdding(true);
    setError(null);
    try {
      await inviteLabMember(clean);
      setPeople((ps) => [...(ps ?? []), { email: clean, role: 'member', invited_at: new Date().toISOString() }]);
      setEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t add that email. Try again?');
    }
    setAdding(false);
  }

  async function remove() {
    if (!toRemove) return;
    setRemoving(true);
    try {
      await removeLabMember(toRemove.email);
      setPeople((ps) => ps?.filter((p) => p.email !== toRemove.email) ?? null);
      setToRemove(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t remove that email. Try again?');
    }
    setRemoving(false);
  }

  return (
    <div className="forms-list">
      <div className="list-head">
        <div>
          <h2>People</h2>
          <p className="lead">
            Only emails on this list can make a lab account. Adding one sends nothing: tell them to sign up at {DOOR} with that
            email.
          </p>
        </div>
      </div>

      <form className="people-add" onSubmit={add} noValidate>
        <input
          className="fill-input"
          type="email"
          aria-label="Email to invite"
          placeholder="name@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button type="submit" loading={adding}>
          Invite
        </Button>
      </form>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}

      {people === null && !error ? (
        <div className="loading">
          <span className="spinner" />
        </div>
      ) : null}

      <ul className="form-cards">
        {people?.map((p) => (
          <li key={p.email} className="form-card person">
            <span className="form-card-main">
              <span className={`chip ${p.role === 'owner' ? 'published' : 'draft'}`}>{p.role === 'owner' ? 'Owner' : 'Member'}</span>
              <span className="form-card-title">{p.email}</span>
            </span>
            {p.role === 'member' ? (
              <div className="form-card-actions">
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Remove ${p.email}`}
                  title="Remove from the lab"
                  onClick={() => setToRemove(p)}>
                  <Icon name="trash" />
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={!!toRemove}
        title="Remove from the lab?"
        body={`${toRemove?.email ?? ''} won’t be able to get into the lab any more.`}
        confirmLabel="Remove"
        busy={removing}
        onConfirm={remove}
        onCancel={() => setToRemove(null)}
      />
    </div>
  );
}
