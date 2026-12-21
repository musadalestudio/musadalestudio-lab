import { useEffect } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';

import { useAuth } from '../lib/auth';
import { DOOR } from '../lib/door';

const YEAR = new Date().getFullYear();

/** Header (studio name, log out) and footer around every page. */
export function Layout() {
  const { member: session, logOut } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    document.title = 'musadale studio · lab';
  }, []);
  return (
    <div className="page">
      <header className="top">
        <Link to={session ? '/' : DOOR} className="wordmark" aria-label="musadale studio lab, home">
          musadale studio <span className="lab-tag">lab</span>
        </Link>
        {session ? (
          <button className="btn btn-outline btn-sm" onClick={async () => { navigate(DOOR, { replace: true }); await logOut(); }}>
            Log out
          </button>
        ) : null}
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
