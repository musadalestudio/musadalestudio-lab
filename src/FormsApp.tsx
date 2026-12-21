import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { AuthProvider } from './lib/auth';
import { FillForm } from './pages/forms/FillForm';

/**
 * The forms-only site (VITE_SITE=forms), deployed on its own neutral address.
 * It can only show a published form at /f/<code>. No lab pages, no lab
 * header, and the lab's code isn't even in this build.
 */
export default function FormsApp() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="f/:slug" element={<FillForm />} />
          <Route path="*" element={<Nothing />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

/** Anything that isn't a form link: a plain, quiet page. */
function Nothing() {
  return (
    <div className="fill-page">
      <div className="fill-done">
        <h1>Nothing here</h1>
        <p className="lead">If someone sent you a form, open the full link they shared.</p>
      </div>
    </div>
  );
}
