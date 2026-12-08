import { BedDouble, LogOut, UserRound } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';

import { useAuth } from '../../features/auth/hooks/useAuth.js';

export default function AppLayout() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <Link className="brand" to="/" aria-label="StayHub 홈">
          <span className="brand-mark"><BedDouble size={22} /></span>
          <span>StayHub</span>
        </Link>
        <nav className="main-nav" aria-label="주요 메뉴">
          <NavLink to="/hotels">호텔</NavLink>
          {isAuthenticated ? (
            <>
              <NavLink to="/account"><UserRound size={17} /> {user?.name}</NavLink>
              <NavLink to="/reservations">내 예약</NavLink>
              {user?.role === 'admin' && <><NavLink to="/admin/hotels">숙소 관리</NavLink><NavLink to="/admin/reservations">프런트</NavLink></>}
              <button className="nav-button" type="button" onClick={handleLogout}>
                <LogOut size={17} /> 로그아웃
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">로그인</NavLink>
              <Link className="header-cta" to="/signup">회원가입</Link>
            </>
          )}
        </nav>
      </header>
      <main><Outlet /></main>
      <footer className="site-footer">
        <span>© 2026 StayHub</span>
        <span>당신의 다음 머무름을 더 가깝게</span>
      </footer>
    </div>
  );
}
