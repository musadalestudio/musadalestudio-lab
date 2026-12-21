import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { Layout } from './components/Layout';
import { AuthProvider, useAuth } from './lib/auth';
import { AuthCard } from './pages/AuthPages';
import { FillForm } from './pages/forms/FillForm';
import { FormEditor } from './pages/forms/FormEditor';
import { Home } from './pages/Home';

/** Pages behind the lab door: only for people who are logged in. */
function Members({ children }: { children: ReactNode }) {
  const { member: session, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="loading"><span className="spinner" /></div>;
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="login" element={<AuthCard key="auth" initial="login" />} />
            <Route path="signup" element={<AuthCard key="auth" initial="signup" />} />
            <Route path="forms/:id" element={<Members><FormEditor /></Members>} />
          </Route>
          {/* No lab header on these: they're what people filling in a form see. */}
          <Route path="forms/:id/preview" element={<Members><FillForm preview /></Members>} />
          <Route path="f/:slug" element={<FillForm />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
