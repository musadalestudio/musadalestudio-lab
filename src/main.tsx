import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

/**
 * One codebase, two sites:
 * - the lab (default), where the team builds forms
 * - the forms-only site (VITE_SITE=forms), the neutral address people open
 *   shared forms on. Its build leaves the lab out completely.
 */
const Site =
  import.meta.env.VITE_SITE === 'forms' ? lazy(() => import('./FormsApp.tsx')) : lazy(() => import('./App.tsx'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <Site />
    </Suspense>
  </StrictMode>,
);
