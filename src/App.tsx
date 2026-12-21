import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';

import { Blank } from './components/Blank';
import { Layout } from './components/Layout';
import { AuthProvider, useAuth } from './lib/auth';
import { DOOR } from './lib/door';
import { AuthCard } from './pages/AuthPages';
import { FillForm } from './pages/forms/FillForm';
import { FormEditor } from './pages/forms/FormEditor';
import { Home } from './pages/Home';

/**
 * The lab itself: only for people with a lab account. Anyone else, while we
 * check and after, sees a blank white page.
 */
function LabOnly({ children }: { children?: ReactNode }) {
  const { member, loading } = useAuth();
  if (loading || !member) return <Blank />;
  return children ?? <Outlet />;
}

/** The front door and its log-in pages: for logged-out visitors only. */
function DoorOnly({ children }: { children: ReactNode }) {
  const { member, loading } = useAuth();
  if (loading) return <Blank />;
  if (member) return <Navigate to="/" replace />;
  return children;
}

const door = DOOR.replace(/^\//, '');

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path={door} element={<DoorOnly><Home /></DoorOnly>} />
            <Route path={`${door}/login`} element={<DoorOnly><AuthCard key="auth" initial="login" /></DoorOnly>} />
            <Route path={`${door}/signup`} element={<DoorOnly><AuthCard key="auth" initial="signup" /></DoorOnly>} />
          </Route>
          <Route element={<LabOnly />}>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="forms/:id" element={<FormEditor />} />
            </Route>
            {/* No lab header here: it's what people filling in the form see. */}
            <Route path="forms/:id/preview" element={<FillForm preview />} />
          </Route>
          {/* Shared forms: open to whoever the form allows. */}
          <Route path="f/:slug" element={<FillForm />} />
          <Route path="*" element={<Blank />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
