import { useState } from 'react';
import { Link } from 'react-router-dom';

import { OfficeDoodle } from '../components/OfficeDoodle';
import { PillTabs } from '../components/PillTabs';
import { useAuth } from '../lib/auth';
import { DOOR } from '../lib/door';
import { Forms, Placeholder } from './Tabs';

type LabTab = 'forms' | 'placeholder';

const LAB_TABS: { value: LabTab; label: string }[] = [
  { value: 'forms', label: 'Forms' },
  { value: 'placeholder', label: 'Placeholder' },
];

/**
 * The lab home. At the front door (logged out): the office doodle with log in / new account.
 * Logged in: the same hero, then the lab tabs under it (Forms open first).
 */
export function Home() {
  const { member: session, name, loading } = useAuth();
  const [tab, setTab] = useState<LabTab>('forms');

  return (
    <>
      <section className={session ? 'hero full' : 'hero'}>
        <OfficeDoodle />
        <div className="hero-text">
          <p className="eyebrow">musadale studio · lab</p>
          <h1>{session ? `Hey ${firstName(name)}, welcome back to the lab.` : 'The lab, where the studio works things out.'}</h1>
          <p className="lead">
            Our little workshop behind the scenes. Forms, notes and experiments live here before they go out into the
            world.
          </p>
          {!session && !loading ? (
            <div className="hero-actions">
              <Link to={`${DOOR}/login`} className="btn btn-primary">
                Log in
              </Link>
              <Link to={`${DOOR}/signup`} className="btn btn-outline">
                New account
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      {session ? (
        <section className="lab">
          <PillTabs label="Lab sections" tabs={LAB_TABS} value={tab} onChange={setTab} />
          <div role="tabpanel">{tab === 'forms' ? <Forms /> : <Placeholder />}</div>
        </section>
      ) : null}
    </>
  );
}

function firstName(name: string | null) {
  return name?.trim().split(/\s+/)[0] || 'there';
}
