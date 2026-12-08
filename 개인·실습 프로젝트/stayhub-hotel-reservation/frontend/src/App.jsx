import { Navigate, Route, Routes } from 'react-router-dom';

import AppLayout from './components/layout/AppLayout.jsx';
import ProtectedRoute from './components/common/ProtectedRoute.jsx';
import AdminRoute from './components/common/AdminRoute.jsx';
import LoginPage from './features/auth/pages/LoginPage.jsx';
import SignupPage from './features/auth/pages/SignupPage.jsx';
import AccountPage from './features/auth/pages/AccountPage.jsx';
import HomePage from './features/hotels/pages/HomePage.jsx';
import HotelListPage from './features/hotels/pages/HotelListPage.jsx';
import HotelAdminPage from './features/hotels/pages/HotelAdminPage.jsx';
import HotelDetailPage from './features/hotels/pages/HotelDetailPage.jsx';
import ReservationCompletePage from './features/reservations/pages/ReservationCompletePage.jsx';
import ReservationListPage from './features/reservations/pages/ReservationListPage.jsx';
import ReservationAdminPage from './features/reservations/pages/ReservationAdminPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="hotels" element={<HotelListPage />} />
        <Route path="hotels/:hotelId" element={<HotelDetailPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="signup" element={<SignupPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="account" element={<AccountPage />} />
          <Route path="reservations" element={<ReservationListPage />} />
          <Route path="reservations/complete" element={<ReservationCompletePage />} />
          <Route element={<AdminRoute />}>
            <Route path="admin/hotels" element={<HotelAdminPage />} />
            <Route path="admin/reservations" element={<ReservationAdminPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
