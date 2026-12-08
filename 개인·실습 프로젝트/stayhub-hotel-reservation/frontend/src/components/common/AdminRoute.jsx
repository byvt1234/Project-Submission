import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/useAuth.js';

export default function AdminRoute() {
  const { user, isInitializing } = useAuth();
  if (isInitializing) return <div className="page-loading">권한 확인 중…</div>;
  if (user?.role !== 'admin') return <Navigate to="/account" replace />;
  return <Outlet />;
}
