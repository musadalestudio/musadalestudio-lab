/** The two lab tabs. Both are empty shells for now; what goes inside comes next. */

export function Forms() {
  return (
    <section className="tab-page">
      <div className="card empty">
        <h1>Forms</h1>
        <p className="lead">The creator survey will live here. We’re building it next.</p>
        <Sheet />
      </div>
    </section>
  );
}

export function Placeholder() {
  return (
    <section className="tab-page">
      <div className="card empty">
        <h1>Placeholder</h1>
        <p className="lead">Saving this spot for whatever the lab needs next.</p>
      </div>
    </section>
  );
}

/** A tiny doodled clipboard for the empty Forms tab. */
function Sheet() {
  return (
    <svg className="mini-doodle" viewBox="0 0 120 120" aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M30 22 L90 20 L92 104 L28 106 Z" fill="var(--paper)" />
        <path d="M48 14 L72 13 L73 27 L47 28 Z" fill="var(--paper)" />
        <path d="M40 46 L46 52 L54 40" />
        <path d="M62 46 L80 45" />
        <path d="M40 68 L46 74 L54 62" />
        <path d="M62 68 L78 67" />
        <path d="M42 88 L52 88 M62 88 L74 87" strokeDasharray="1 6" />
      </g>
    </svg>
  );
}
