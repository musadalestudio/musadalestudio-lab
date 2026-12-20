import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { Layout } from './components/Layout';
import { AuthProvider, useAuth } from './lib/auth';
import { Login, Signup } from './pages/AuthPages';
import { Home } from './pages/Home';
import { Forms, Placeholder } from './pages/Tabs';

/** Pages behind the lab door: only for people who are logged in. */
function Members({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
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
            <Route path="login" element={<Login />} />
            <Route path="signup" element={<Signup />} />
            <Route path="forms" element={<Members><Forms /></Members>} />
            <Route path="placeholder" element={<Members><Placeholder /></Members>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
