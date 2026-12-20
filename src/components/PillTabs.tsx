import { NavLink } from 'react-router-dom';

type Tab = { to: string; label: string };

/**
 * The app's two-way pill switch, as links. The chosen tab gets a white knob
 * with a thin ink outline. Add a tab here when the lab grows.
 */
export function PillTabs({ tabs }: { tabs: Tab[] }) {
  return (
    <nav className="pill-tabs" aria-label="Lab sections">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} className={({ isActive }) => `pill-tab${isActive ? ' active' : ''}`}>
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}
