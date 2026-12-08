import { ArrowLeft, BedDouble, CalendarDays, Check, MapPin, ShieldCheck, Star, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import FormMessage from '../../auth/components/FormMessage.jsx';
import { useAuth } from '../../auth/hooks/useAuth.js';
import { createReservation, checkAvailability } from '../../reservations/api/reservationApi.js';
import { listRooms } from '../../rooms/api/roomApi.js';
import { getHotel } from '../api/hotelApi.js';
import ReviewSection from '../../reviews/components/ReviewSection.jsx';

const localDate = (offset) => { const date = new Date(); date.setDate(date.getDate() + offset); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };
const money = (value) => `${value.toLocaleString('ko-KR')}원`;

export default function HotelDetailPage() {
  const { hotelId } = useParams();
  const { token, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [hotel, setHotel] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [search, setSearch] = useState({ checkIn: localDate(1), checkOut: localDate(2), adults: '2', children: '0' });
  const [availability, setAvailability] = useState({});
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [bookingRoom, setBookingRoom] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    Promise.all([getHotel(hotelId), listRooms(hotelId)])
      .then(([hotelResult, roomResult]) => { setHotel(hotelResult.data.hotel); setRooms(roomResult.data.rooms); })
      .catch((error) => setMessage({ error }))
      .finally(() => setLoading(false));
  }, [hotelId]);

  const nights = useMemo(() => {
    const diff = new Date(`${search.checkOut}T00:00:00`) - new Date(`${search.checkIn}T00:00:00`);
    return Math.max(Math.round(diff / 86400000), 0);
  }, [search.checkIn, search.checkOut]);

  const findRooms = async (event) => {
    event?.preventDefault(); setMessage(null);
    if (!nights) { setMessage({ error: { message: '체크아웃은 체크인 이후여야 합니다.' } }); return; }
    setChecking(true);
    const results = await Promise.all(rooms.map(async (room) => {
      try { const result = await checkAvailability(room._id, search); return [room._id, { data: result.data.availability }]; }
      catch (error) { return [room._id, { error }]; }
    }));
    setAvailability(Object.fromEntries(results)); setChecking(false);
  };

  const reserve = async (room) => {
    if (!isAuthenticated) { navigate('/login', { state: { from: location.pathname } }); return; }
    setBookingRoom(room._id); setMessage(null);
    try {
      const result = await createReservation({ roomId: room._id, checkIn: search.checkIn, checkOut: search.checkOut, guests: { adults: Number(search.adults), children: Number(search.children) } }, token);
      navigate('/reservations/complete', { state: { reservation: result.data.reservation, hotel, room } });
    } catch (error) { setMessage({ error }); } finally { setBookingRoom(null); }
  };

  const refreshHotel = async () => {
    const result = await getHotel(hotelId);
    setHotel(result.data.hotel);
  };

  if (loading) return <div className="page-loading">호텔 정보를 불러오는 중…</div>;
  if (!hotel) return <section className="catalog-page"><FormMessage message={message?.error?.message || '호텔을 찾을 수 없습니다.'} /></section>;

  return (
    <section className="hotel-detail-page">
      <Link className="detail-back" to="/hotels"><ArrowLeft size={17} /> 호텔 목록</Link>
      <div className="detail-hero"><div className="detail-copy"><div className="hotel-rating"><Star size={15} fill="currentColor" /> {hotel.averageRating.toFixed(1)} <span>후기 {hotel.reviewCount}개</span></div><h1>{hotel.name}</h1><p className="detail-address"><MapPin size={17} /> {hotel.address}</p><p className="detail-description">{hotel.description}</p><div className="amenity-row">{hotel.amenities.map((item) => <span key={item}><Check size={13} /> {item}</span>)}</div></div><div className="detail-image" style={hotel.images?.[0] ? { backgroundImage: `url(${hotel.images[0]})` } : undefined}>{!hotel.images?.[0] && <><BedDouble size={58} /><span>STAYHUB · {hotel.region}</span></>}</div></div>
      <form className="booking-search" onSubmit={findRooms}><label><span>체크인</span><div><CalendarDays size={18} /><input type="date" min={localDate(0)} value={search.checkIn} onChange={(e) => setSearch({ ...search, checkIn: e.target.value })} /></div></label><label><span>체크아웃</span><div><CalendarDays size={18} /><input type="date" min={search.checkIn || localDate(0)} value={search.checkOut} onChange={(e) => setSearch({ ...search, checkOut: e.target.value })} /></div></label><label><span>인원</span><div className="guest-inline"><Users size={18} /><select value={search.adults} onChange={(e) => setSearch({ ...search, adults: e.target.value })}>{[1,2,3,4,5,6].map((count) => <option key={count} value={count}>성인 {count}</option>)}</select><select value={search.children} onChange={(e) => setSearch({ ...search, children: e.target.value })}>{[0,1,2,3,4].map((count) => <option key={count} value={count}>아동 {count}</option>)}</select></div></label><div className="night-summary"><span>숙박</span><strong>{nights}박</strong></div><button type="submit" disabled={checking}>{checking ? '확인 중…' : '객실 검색'}</button></form>
      {message && <FormMessage message={message.error?.message} errors={message.error?.errors} />}
      <div className="room-section-heading"><div><p className="eyebrow">ROOM COLLECTION</p><h2>객실을 선택하세요</h2></div><span>{rooms.length}개의 객실 유형</span></div>
      {rooms.length === 0 && <div className="empty-state"><BedDouble size={28} /><strong>등록된 객실이 없습니다.</strong></div>}
      <div className="room-option-list">{rooms.map((room) => {
        const result = availability[room._id];
        const capacityOk = Number(search.adults) <= room.capacity.adults && Number(search.children) <= room.capacity.children;
        const available = result?.data?.available;
        return <article className="room-option" key={room._id}><div className="room-option-image" style={room.images?.[0] ? { backgroundImage: `url(${room.images[0]})` } : undefined}>{!room.images?.[0] && <BedDouble size={38} />}</div><div className="room-option-copy"><div><h3>{room.name}</h3><p>{room.description || '편안한 휴식을 위한 StayHub 객실입니다.'}</p><span className="capacity"><Users size={14} /> 성인 {room.capacity.adults} · 아동 {room.capacity.children}</span><div className="amenity-row small">{room.amenities.map((item) => <span key={item}>{item}</span>)}</div></div><div className="room-booking"><small>1박 기준</small><strong>{money(room.pricePerNight)}</strong>{nights > 0 && <p>총 {money(room.pricePerNight * nights)} · {nights}박</p>}{!capacityOk && <span className="availability-tag no"><X size={13} /> 인원 초과</span>}{capacityOk && result?.data && <span className={`availability-tag ${available ? 'yes' : 'no'}`}>{available ? <><Check size={13} /> {result.data.availableRooms}실 가능</> : <><X size={13} /> 예약 마감</>}</span>}{result?.error && <span className="availability-tag no">조회 실패</span>}<button type="button" disabled={!capacityOk || !available || bookingRoom === room._id} onClick={() => reserve(room)}>{bookingRoom === room._id ? '예약 중…' : result ? '예약하기' : '날짜를 먼저 검색하세요'}</button></div></div></article>;
      })}</div>
      <div className="booking-policy"><ShieldCheck size={21} /><div><strong>안전한 예약 확인</strong><p>최종 가격과 객실 재고는 예약 요청 시 서버에서 다시 검증합니다.</p></div></div>
      <div id="reviews"><ReviewSection hotelId={hotelId} onChanged={refreshHotel} /></div>
    </section>
  );
}
