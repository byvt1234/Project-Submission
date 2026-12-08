import {
  BedDouble, CalendarDays, ChevronDown, ChevronUp, LogIn, LogOut,
  MapPin, MessageSquareText, ReceiptText, Users, XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import FormMessage from '../../auth/components/FormMessage.jsx';
import { useAuth } from '../../auth/hooks/useAuth.js';
import {
  cancelReservation, checkInReservation, checkOutReservation,
  getReservation, listReservations,
} from '../api/reservationApi.js';

const statusMap = {
  confirmed: '예약 확정', checked_in: '체크인', cancelled: '예약 취소', completed: '숙박 완료',
};
const formatDate = (value) => new Intl.DateTimeFormat('ko-KR', {
  month: 'short', day: 'numeric', weekday: 'short', timeZone: 'UTC',
}).format(new Date(value));

export default function ReservationListPage() {
  const { token } = useAuth();
  const [status, setStatus] = useState('');
  const [reservations, setReservations] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [detail, setDetail] = useState(null);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const result = await listReservations(token, status);
      setReservations(result.data.reservations);
    } catch (error) {
      setMessage({ error });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [status]);

  const toggle = async (reservationId) => {
    if (expanded === reservationId) {
      setExpanded(null);
      setDetail(null);
      return;
    }
    setExpanded(reservationId);
    try {
      const result = await getReservation(reservationId, token);
      setDetail(result.data.reservation);
    } catch (error) {
      setMessage({ error });
    }
  };

  const cancel = async (reservation) => {
    if (!window.confirm(`${reservation.hotel.name} 예약을 취소할까요?`)) return;
    try {
      const result = await cancelReservation(reservation._id, token);
      setMessage({ type: 'success', text: result.message });
      await load();
    } catch (error) {
      setMessage({ error });
    }
  };

  const changeStayStatus = async (reservation, action) => {
    setMessage(null);
    try {
      const result = action === 'check-in'
        ? await checkInReservation(reservation._id, token)
        : await checkOutReservation(reservation._id, token);
      setMessage({ type: 'success', text: result.message });
      await load();
    } catch (error) {
      setMessage({ error });
    }
  };

  return (
    <section className="reservation-page">
      <div className="reservation-heading">
        <div><p className="eyebrow">MY STAYS</p><h1>나의 예약</h1><p>다가오는 여행과 지난 숙박 내역을 확인하세요.</p></div>
        <div className="status-tabs">
          {[[ '', '전체' ], [ 'confirmed', '확정' ], [ 'checked_in', '체크인' ], [ 'completed', '완료' ], [ 'cancelled', '취소' ]].map(([value, label]) => (
            <button className={status === value ? 'active' : ''} type="button" key={value} onClick={() => setStatus(value)}>{label}</button>
          ))}
        </div>
      </div>
      {message && <FormMessage type={message.type} message={message.text || message.error?.message} errors={message.error?.errors} />}
      {loading && <div className="empty-state">예약을 불러오는 중입니다…</div>}
      {!loading && reservations.length === 0 && <div className="empty-state"><ReceiptText size={30} /><strong>예약 내역이 없습니다.</strong><span>마음에 드는 호텔에서 첫 예약을 시작해 보세요.</span></div>}
      <div className="reservation-list">
        {reservations.map((reservation) => (
          <article className="reservation-card" key={reservation._id}>
            <div className="reservation-image" style={reservation.hotel.images?.[0] ? { backgroundImage: `url(${reservation.hotel.images[0]})` } : undefined}>{!reservation.hotel.images?.[0] && <BedDouble size={34} />}</div>
            <div className="reservation-main">
              <span className={`reservation-status ${reservation.status}`}>{statusMap[reservation.status]}</span>
              <h2>{reservation.hotel.name}</h2>
              <p><MapPin size={14} /> {reservation.hotel.region} · {reservation.room.name}</p>
              <div className="reservation-facts"><span><CalendarDays size={15} /> {formatDate(reservation.checkIn)} — {formatDate(reservation.checkOut)} · {reservation.nights}박</span><span><Users size={15} /> 성인 {reservation.guests.adults} · 아동 {reservation.guests.children}</span></div>
              {expanded === reservation._id && detail && <div className="reservation-detail"><div><span>예약번호</span><code>{detail._id}</code></div><div><span>1박 가격</span><strong>{detail.pricePerNight.toLocaleString()}원</strong></div><div><span>총 금액</span><strong>{detail.totalPrice.toLocaleString()}원</strong></div></div>}
            </div>
            <div className="reservation-actions">
              <strong>{reservation.totalPrice.toLocaleString()}원</strong>
              <button type="button" onClick={() => toggle(reservation._id)}>{expanded === reservation._id ? <ChevronUp size={16} /> : <ChevronDown size={16} />} 상세</button>
              {reservation.status === 'confirmed' && <button className="stay-button" type="button" onClick={() => changeStayStatus(reservation, 'check-in')}><LogIn size={16} /> 체크인</button>}
              {reservation.status === 'checked_in' && <button className="stay-button" type="button" onClick={() => changeStayStatus(reservation, 'check-out')}><LogOut size={16} /> 체크아웃</button>}
              {reservation.status === 'completed' && <Link className="review-button" to={`/hotels/${reservation.hotel._id}?reviewReservation=${reservation._id}#reviews`}><MessageSquareText size={16} /> 후기 작성</Link>}
              {reservation.status === 'confirmed' && <button className="cancel-button" type="button" onClick={() => cancel(reservation)}><XCircle size={16} /> 예약 취소</button>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
