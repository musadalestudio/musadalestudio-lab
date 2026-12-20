import { Link } from 'react-router-dom';

import { OfficeDoodle } from '../components/OfficeDoodle';
import { useAuth } from '../lib/auth';

/** The hero: the studio's office doodle and a short hello. */
export function Home() {
  const { session, name } = useAuth();
  return (
    <section className="hero">
      <OfficeDoodle />
      <div className="hero-text">
        <p className="eyebrow">musadale studio · lab</p>
        <h1>{session ? `Hey ${firstName(name)}, welcome back to the lab.` : 'The lab, where the studio works things out.'}</h1>
        <p className="lead">
          Our little workshop behind the scenes. Forms, notes and experiments live here before they go out into the
          world.
        </p>
        <div className="hero-actions">
          {session ? (
            <Link to="/forms" className="btn btn-primary">
              Open forms
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-primary">
                Log in
              </Link>
              <Link to="/signup" className="btn btn-outline">
                New account
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function firstName(name: string | null) {
  return name?.trim().split(/\s+/)[0] || 'there';
}
