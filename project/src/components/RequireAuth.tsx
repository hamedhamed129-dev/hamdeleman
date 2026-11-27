import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export function RequireAuth() {
  const { session, loading } = useAuth();
  if (loading) return <div className="page-loading">در حال بارگذاری...</div>;
  if (!session) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function RequireProfile() {
  const { profile } = useAuth();
  if (!profile) return <Navigate to="/profile/edit" replace />;
  return <Outlet />;
}

export function RequireAdmin() {
  const { loading, isAdmin } = useAuth();
  if (loading) return <div className="page-loading">در حال بارگذاری...</div>;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}
