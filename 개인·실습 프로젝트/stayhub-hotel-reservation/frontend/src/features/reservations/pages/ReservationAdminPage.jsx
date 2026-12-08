import { CalendarDays, LogIn, LogOut, RefreshCw, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import FormMessage from '../../auth/components/FormMessage.jsx';
import { useAuth } from '../../auth/hooks/useAuth.js';
import { checkInReservation, checkOutReservation, listAllReservations } from '../api/reservationApi.js';

const statusMap = { confirmed: '예약 확정', checked_in: '체크인', completed: '체크아웃 완료', cancelled: '예약 취소' };
const formatDate = (value) => new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(value));

export default function ReservationAdminPage() {
  const { token } = useAuth();
  const [reservations, setReservations] = useState([]);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const load = async () => { setLoading(true); try { const result = await listAllReservations(token); setReservations(result.data.reservations); } catch (error) { setMessage({ error }); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);
  const changeStatus = async (reservation, action) => {
    setMessage(null);
    try { const result = action === 'check-in' ? await checkInReservation(reservation._id, token) : await checkOutReservation(reservation._id, token); setMessage({ type: 'success', text: result.message }); await load(); }
    catch (error) { setMessage({ error }); }
  };
  return <section className="admin-page"><div className="admin-heading"><div><p className="eyebrow">FRONT DESK</p><h1>체크인·체크아웃</h1><p>전체 예약의 실제 입실과 퇴실 상태를 처리합니다.</p></div><button className="secondary-button" type="button" onClick={load}><RefreshCw size={16} /> 새로고침</button></div>{message && <FormMessage type={message.type} message={message.text || message.error?.message} errors={message.error?.errors} />}{loading && <div className="empty-state">예약을 불러오는 중입니다…</div>}<div className="frontdesk-list">{reservations.map((reservation) => <article key={reservation._id}><div className="frontdesk-status"><span className={`reservation-status ${reservation.status}`}>{statusMap[reservation.status]}</span><code>{reservation._id}</code></div><div className="frontdesk-info"><div><strong>{reservation.hotel.name}</strong><span>{reservation.room.name}</span></div><div><UserRound size={15} /><span>{reservation.user?.name}<small>{reservation.user?.email}</small></span></div><div><CalendarDays size={15} /><span>{formatDate(reservation.checkIn)} — {formatDate(reservation.checkOut)}</span></div></div><div className="frontdesk-actions">{reservation.status === 'confirmed' && <button type="button" onClick={() => changeStatus(reservation, 'check-in')}><LogIn size={16} /> 체크인</button>}{reservation.status === 'checked_in' && <button type="button" onClick={() => changeStatus(reservation, 'check-out')}><LogOut size={16} /> 체크아웃</button>}</div></article>)}</div></section>;
}
