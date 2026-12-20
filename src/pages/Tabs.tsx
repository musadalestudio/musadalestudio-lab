/** The two lab tabs: Forms (the forms builder) and Placeholder. */

export { FormsList as Forms } from './forms/FormsList';

export function Placeholder() {
  return (
    <div className="tab-page">
      <div className="card empty">
        <h1>Placeholder</h1>
        <p className="lead">Saving this spot for whatever the lab needs next.</p>
      </div>
    </div>
  );
}

