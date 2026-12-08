import { ArrowRight, CalendarDays, CheckCircle2, MapPin, Users } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';

const date = (value) => new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(new Date(value));

export default function ReservationCompletePage() {
  const { state } = useLocation();
  if (!state?.reservation) return <Navigate to="/reservations" replace />;
  const { reservation, hotel, room } = state;
  return <section className="complete-page"><div className="complete-mark"><CheckCircle2 size={42} /></div><p className="eyebrow">RESERVATION CONFIRMED</p><h1>예약이 완료됐습니다.</h1><p>이제 여행을 기다리는 일만 남았어요.</p><article className="complete-card"><div><span>{hotel.region}</span><h2>{hotel.name}</h2><p>{room.name}</p></div><dl><div><dt><CalendarDays size={16} /> 일정</dt><dd>{date(reservation.checkIn)} — {date(reservation.checkOut)}<small>{reservation.nights}박</small></dd></div><div><dt><Users size={16} /> 인원</dt><dd>성인 {reservation.guests.adults}명 · 아동 {reservation.guests.children}명</dd></div><div><dt><MapPin size={16} /> 총 결제 예정 금액</dt><dd className="complete-price">{reservation.totalPrice.toLocaleString()}원</dd></div></dl><code>예약번호 {reservation._id}</code></article><Link className="primary-button" to="/reservations">내 예약 확인 <ArrowRight size={17} /></Link></section>;
}
