import { useState } from 'react';
import { Link } from 'react-router-dom';

import { OfficeDoodle } from '../components/OfficeDoodle';
import { PillTabs } from '../components/PillTabs';
import { useAuth } from '../lib/auth';
import { useSwipeTabs } from '../lib/useSwipeTabs';
import { DOOR } from '../lib/door';
import { People } from './People';
import { Forms, Placeholder } from './Tabs';

type LabTab = 'forms' | 'placeholder' | 'people';

const LAB_TABS: { value: LabTab; label: string }[] = [
  { value: 'forms', label: 'Forms' },
  { value: 'placeholder', label: 'Placeholder' },
];
/** The owner account also gets People: who can make a lab account. */
const OWNER_TABS: { value: LabTab; label: string }[] = [...LAB_TABS, { value: 'people', label: 'People' }];

/**
 * The lab home. At the front door (logged out): the office doodle with log in / new account.
 * Logged in: the same hero, then the lab tabs under it (Forms open first).
 */
export function Home() {
  const { member: session, role, name, loading } = useAuth();
  const [tab, setTab] = useState<LabTab>('forms');
  const tabs = role === 'owner' ? OWNER_TABS : LAB_TABS;
  const swipe = useSwipeTabs(tabs.map((t) => t.value), tab, setTab);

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
        <section className="lab" {...swipe}>
          <PillTabs label="Lab sections" tabs={tabs} value={tab} onChange={setTab} />
          <div role="tabpanel">
            {tab === 'forms' ? <Forms /> : tab === 'people' && role === 'owner' ? <People /> : <Placeholder />}
          </div>
        </section>
      ) : null}
    </>
  );
}

function firstName(name: string | null) {
  return name?.trim().split(/\s+/)[0] || 'there';
}
