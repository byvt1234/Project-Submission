import { ArrowRight, Building2, MapPin, Search, SlidersHorizontal, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listHotels } from '../api/hotelApi.js';

const formatPrice = (price) => price == null ? '객실 준비 중' : `${price.toLocaleString('ko-KR')}원`;

export default function HotelListPage() {
  const [filters, setFilters] = useState({ name: '', region: '', sort: 'newest' });
  const [applied, setApplied] = useState(filters);
  const [state, setState] = useState({ loading: true, error: null, hotels: [], pagination: null });

  useEffect(() => {
    setState((current) => ({ ...current, loading: true, error: null }));
    listHotels(applied)
      .then((result) => setState({ loading: false, error: null, ...result.data }))
      .catch((error) => setState({ loading: false, error, hotels: [], pagination: null }));
  }, [applied]);

  const submit = (event) => { event.preventDefault(); setApplied(filters); };

  return (
    <section className="catalog-page">
      <div className="catalog-hero"><p className="eyebrow">CURATED STAYS</p><h1>오늘의 머무름을<br />찾아보세요.</h1><p>StayHub에 직접 등록한 호텔과 객실을 검색합니다.</p></div>
      <form className="hotel-search" onSubmit={submit}>
        <label><span>호텔명</span><div><Search size={18} /><input placeholder="호텔 이름 검색" value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} /></div></label>
        <label><span>지역</span><div><MapPin size={18} /><input placeholder="서울, 부산, 제주" value={filters.region} onChange={(e) => setFilters({ ...filters, region: e.target.value })} /></div></label>
        <label><span>정렬</span><div><SlidersHorizontal size={18} /><select value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}><option value="newest">최근 등록순</option><option value="price_asc">낮은 가격순</option><option value="price_desc">높은 가격순</option><option value="rating_desc">평점순</option></select></div></label>
        <button type="submit">검색</button>
      </form>
      <div className="catalog-meta"><h2>호텔 컬렉션</h2><span>{state.pagination?.total ?? 0}개의 호텔</span></div>
      {state.loading && <div className="empty-state">호텔을 불러오는 중입니다…</div>}
      {state.error && <div className="empty-state error">{state.error.message}</div>}
      {!state.loading && !state.error && state.hotels.length === 0 && <div className="empty-state"><Building2 size={28} /><strong>등록된 호텔이 없습니다.</strong><span>관리자 화면에서 첫 호텔을 등록해 보세요.</span></div>}
      <div className="hotel-grid">
        {state.hotels.map((hotel, index) => (
          <article className="hotel-card" key={hotel._id}>
            <div className={`hotel-image tone-${index % 3}`} style={hotel.images?.[0] ? { backgroundImage: `url(${hotel.images[0]})` } : undefined}><span>{hotel.region}</span>{!hotel.images?.[0] && <Building2 size={48} />}</div>
            <div className="hotel-card-body"><div className="hotel-rating"><Star size={14} fill="currentColor" /> {hotel.averageRating.toFixed(1)} <span>({hotel.reviewCount})</span></div><h3>{hotel.name}</h3><p><MapPin size={14} /> {hotel.address}</p><div className="hotel-card-footer"><strong>{formatPrice(hotel.minPrice)} <small>{hotel.minPrice != null && '/ 1박'}</small></strong><Link to={`/hotels/${hotel._id}`}>상세 보기 <ArrowRight size={15} /></Link></div></div>
          </article>
        ))}
      </div>
    </section>
  );
}
