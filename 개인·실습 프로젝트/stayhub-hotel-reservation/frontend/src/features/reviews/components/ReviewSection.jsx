import { MessageSquareText, Star, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import FormMessage from '../../auth/components/FormMessage.jsx';
import { useAuth } from '../../auth/hooks/useAuth.js';
import { listReservations } from '../../reservations/api/reservationApi.js';
import * as reviewApi from '../api/reviewApi.js';

const formatDate = (value) => new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(value));

export default function ReviewSection({ hotelId, onChanged }) {
  const { token, user, isAuthenticated } = useAuth();
  const [searchParams] = useSearchParams();
  const [reviews, setReviews] = useState([]);
  const [eligibleReservations, setEligibleReservations] = useState([]);
  const [form, setForm] = useState({ reservationId: '', rating: 5, content: '' });
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadReviews = async () => {
    const result = await reviewApi.listReviews(hotelId);
    setReviews(result.data.reviews);
    return result.data.reviews;
  };
  const loadEligibility = async (currentReviews = reviews) => {
    if (!isAuthenticated) { setEligibleReservations([]); return; }
    const result = await listReservations(token, 'completed');
    const reviewed = new Set(currentReviews.map((review) => String(review.reservation)));
    setEligibleReservations(result.data.reservations.filter((reservation) => String(reservation.hotel._id) === hotelId && !reviewed.has(String(reservation._id))));
  };

  useEffect(() => {
    loadReviews().then(loadEligibility).catch((error) => setMessage({ error }));
  }, [hotelId, token, isAuthenticated]);

  useEffect(() => {
    if (form.reservationId || !eligibleReservations.length) return;
    const requestedReservation = searchParams.get('reviewReservation');
    const selected = eligibleReservations.find(
      (reservation) => reservation._id === requestedReservation,
    ) || eligibleReservations[0];
    setForm((current) => ({ ...current, reservationId: selected._id }));
  }, [eligibleReservations, form.reservationId, searchParams]);

  const average = useMemo(() => reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0, [reviews]);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setMessage(null);
    try {
      const result = await reviewApi.createReview(hotelId, { ...form, rating: Number(form.rating) }, token);
      setMessage({ type: 'success', text: result.message }); setForm({ reservationId: '', rating: 5, content: '' });
      const current = await loadReviews(); await loadEligibility(current); await onChanged?.();
    } catch (error) { setMessage({ error }); } finally { setBusy(false); }
  };
  const remove = async (review) => {
    if (!window.confirm('이 후기를 삭제할까요?')) return;
    try { const result = await reviewApi.deleteReview(review._id, token); setMessage({ type: 'success', text: result.message }); const current = await loadReviews(); await loadEligibility(current); await onChanged?.(); }
    catch (error) { setMessage({ error }); }
  };

  return <section className="review-section"><div className="review-heading"><div><p className="eyebrow">GUEST REVIEWS</p><h2>머문 사람들의 이야기</h2></div><div className="review-summary"><strong>{average.toFixed(1)}</strong><span><span>{[1,2,3,4,5].map((value) => <Star key={value} size={13} fill={value <= Math.round(average) ? 'currentColor' : 'none'} />)}</span>{reviews.length}개의 후기</span></div></div>{message && <FormMessage type={message.type} message={message.text || message.error?.message} errors={message.error?.errors} />}{isAuthenticated && eligibleReservations.length > 0 && <form className="review-form" onSubmit={submit}><div className="review-form-top"><label>숙박 예약<select value={form.reservationId} onChange={(e) => setForm({ ...form, reservationId: e.target.value })}>{eligibleReservations.map((reservation) => <option key={reservation._id} value={reservation._id}>{reservation.room.name} · {formatDate(reservation.checkOut)} 체크아웃</option>)}</select></label><fieldset><legend>별점</legend><div className="star-input">{[1,2,3,4,5].map((value) => <button type="button" key={value} aria-label={`${value}점`} onClick={() => setForm({ ...form, rating: value })}><Star size={24} fill={value <= form.rating ? 'currentColor' : 'none'} /></button>)}</div></fieldset></div><label>후기<textarea required minLength="5" maxLength="1000" rows="4" placeholder="숙박 경험을 5자 이상 남겨주세요." value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></label><div className="review-submit"><span>{form.content.length} / 1000</span><button type="submit" disabled={busy}>{busy ? '등록 중…' : '후기 등록'}</button></div></form>}{isAuthenticated && eligibleReservations.length === 0 && <div className="review-notice">체크아웃이 완료되고 아직 후기를 작성하지 않은 예약이 있으면 후기 작성란이 표시됩니다.</div>}{!isAuthenticated && <div className="review-notice">로그인하면 체크아웃이 완료된 숙박에 후기를 남길 수 있습니다.</div>}<div className="review-list">{reviews.length === 0 && <div className="empty-state"><MessageSquareText size={28} /><strong>아직 후기가 없습니다.</strong><span>첫 번째 숙박 후기를 남겨보세요.</span></div>}{reviews.map((review) => <article className="review-card" key={review._id}><div className="review-author"><span>{review.user.name.slice(0,1)}</span><div><strong>{review.user.name}</strong><small>{formatDate(review.createdAt)}</small></div>{String(review.user._id) === String(user?.id) && <button type="button" title="내 후기 삭제" onClick={() => remove(review)}><Trash2 size={16} /></button>}</div><div className="review-stars">{[1,2,3,4,5].map((value) => <Star key={value} size={14} fill={value <= review.rating ? 'currentColor' : 'none'} />)}<strong>{review.rating}.0</strong></div><p>{review.content}</p></article>)}</div></section>;
}
