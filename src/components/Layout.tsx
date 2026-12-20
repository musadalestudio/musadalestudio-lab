import { Link, Outlet } from 'react-router-dom';

import { useAuth } from '../lib/auth';
import { PillTabs } from './PillTabs';

const LAB_TABS = [
  { to: '/forms', label: 'Forms' },
  { to: '/placeholder', label: 'Placeholder' },
];

const YEAR = new Date().getFullYear();

/** Header (studio name, tabs, account) and footer around every page. */
export function Layout() {
  const { session, name, logOut } = useAuth();
  return (
    <div className="page">
      <header className={session ? 'top' : 'top no-tabs'}>
        <Link to="/" className="wordmark" aria-label="musadale studio lab, home">
          musadale studio <span className="lab-tag">lab</span>
        </Link>
        {session ? <PillTabs tabs={LAB_TABS} /> : null}
        <div className="account">
          {session ? (
            <>
              <span className="who">{name ?? 'You'}</span>
              <button className="btn btn-text" onClick={logOut}>
                Log out
              </button>
            </>
          ) : (
            <Link className="btn btn-text" to="/login">
              Log in
            </Link>
          )}
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="foot">
        <span>© {YEAR} musadale studio</span>
        <span>The studio’s behind-the-scenes workshop.</span>
      </footer>
    </div>
  );
}
