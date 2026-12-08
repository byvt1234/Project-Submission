import { BedDouble, Building2, Edit3, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import FormMessage from '../../auth/components/FormMessage.jsx';
import { useAuth } from '../../auth/hooks/useAuth.js';
import * as hotelApi from '../api/hotelApi.js';
import * as roomApi from '../../rooms/api/roomApi.js';

const emptyHotel = { name: '', region: '', address: '', description: '', amenities: '', images: '' };
const emptyRoom = { name: '', description: '', pricePerNight: '', adults: '2', children: '0', totalRooms: '1', amenities: '', images: '' };
const splitList = (value) => value.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);

export default function HotelAdminPage() {
  const { token } = useAuth();
  const [hotels, setHotels] = useState([]);
  const [hotelForm, setHotelForm] = useState(emptyHotel);
  const [editingHotel, setEditingHotel] = useState(null);
  const [selectedHotel, setSelectedHotel] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [roomForm, setRoomForm] = useState(emptyRoom);
  const [editingRoom, setEditingRoom] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadHotels = async () => {
    try { const result = await hotelApi.listHotels({ limit: 50 }); setHotels(result.data.hotels); }
    catch (error) { setMessage({ type: 'error', error }); }
  };
  const loadRooms = async (hotel) => {
    setSelectedHotel(hotel);
    try { const result = await roomApi.listRooms(hotel._id); setRooms(result.data.rooms); }
    catch (error) { setMessage({ type: 'error', error }); }
  };
  useEffect(() => { loadHotels(); }, []);

  const hotelPayload = () => ({ ...hotelForm, amenities: splitList(hotelForm.amenities), images: splitList(hotelForm.images) });
  const submitHotel = async (event) => {
    event.preventDefault(); setBusy(true); setMessage(null);
    try {
      const result = editingHotel ? await hotelApi.updateHotel(editingHotel._id, hotelPayload(), token) : await hotelApi.createHotel(hotelPayload(), token);
      setMessage({ type: 'success', text: result.message }); setHotelForm(emptyHotel); setEditingHotel(null); await loadHotels();
    } catch (error) { setMessage({ type: 'error', error }); } finally { setBusy(false); }
  };
  const startHotelEdit = (hotel) => { setEditingHotel(hotel); setHotelForm({ name: hotel.name, region: hotel.region, address: hotel.address, description: hotel.description, amenities: hotel.amenities.join(', '), images: hotel.images.join('\n') }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const removeHotel = async (hotel) => {
    if (!window.confirm(`${hotel.name}과 소속 객실을 목록에서 삭제할까요?`)) return;
    try { await hotelApi.deleteHotel(hotel._id, token); if (selectedHotel?._id === hotel._id) { setSelectedHotel(null); setRooms([]); } await loadHotels(); setMessage({ type: 'success', text: '호텔을 삭제했습니다.' }); } catch (error) { setMessage({ type: 'error', error }); }
  };

  const roomPayload = () => ({ name: roomForm.name, description: roomForm.description, pricePerNight: Number(roomForm.pricePerNight), capacity: { adults: Number(roomForm.adults), children: Number(roomForm.children) }, totalRooms: Number(roomForm.totalRooms), amenities: splitList(roomForm.amenities), images: splitList(roomForm.images) });
  const submitRoom = async (event) => {
    event.preventDefault(); setBusy(true); setMessage(null);
    try {
      const result = editingRoom ? await roomApi.updateRoom(editingRoom._id, roomPayload(), token) : await roomApi.createRoom(selectedHotel._id, roomPayload(), token);
      setMessage({ type: 'success', text: result.message }); setRoomForm(emptyRoom); setEditingRoom(null); await loadRooms(selectedHotel); await loadHotels();
    } catch (error) { setMessage({ type: 'error', error }); } finally { setBusy(false); }
  };
  const startRoomEdit = (room) => { setEditingRoom(room); setRoomForm({ name: room.name, description: room.description || '', pricePerNight: String(room.pricePerNight), adults: String(room.capacity.adults), children: String(room.capacity.children), totalRooms: String(room.totalRooms), amenities: room.amenities.join(', '), images: room.images.join('\n') }); };
  const removeRoom = async (room) => {
    if (!window.confirm(`${room.name} 객실을 삭제할까요?`)) return;
    try { await roomApi.deleteRoom(room._id, token); await loadRooms(selectedHotel); await loadHotels(); setMessage({ type: 'success', text: '객실을 삭제했습니다.' }); } catch (error) { setMessage({ type: 'error', error }); }
  };

  return (
    <section className="admin-page">
      <div className="admin-heading"><div><p className="eyebrow">INVENTORY MANAGEMENT</p><h1>호텔과 객실 관리</h1><p>StayHub에 노출할 숙소 데이터를 직접 등록하고 수정합니다.</p></div><button className="secondary-button" type="button" onClick={loadHotels}><RefreshCw size={16} /> 새로고침</button></div>
      {message && <FormMessage type={message.type} message={message.text || message.error?.message} errors={message.error?.errors} />}
      <div className="admin-layout">
        <form className="management-form" onSubmit={submitHotel}><div className="form-title"><Building2 size={20} /><div><h2>{editingHotel ? '호텔 수정' : '새 호텔 등록'}</h2><p>필수 정보와 선택 정보를 입력하세요.</p></div>{editingHotel && <button type="button" onClick={() => { setEditingHotel(null); setHotelForm(emptyHotel); }}><X size={18} /></button>}</div><div className="management-fields"><label>호텔명<input required value={hotelForm.name} onChange={(e) => setHotelForm({ ...hotelForm, name: e.target.value })} /></label><div className="field-row"><label>지역<input required placeholder="서울" value={hotelForm.region} onChange={(e) => setHotelForm({ ...hotelForm, region: e.target.value })} /></label><label>주소<input required value={hotelForm.address} onChange={(e) => setHotelForm({ ...hotelForm, address: e.target.value })} /></label></div><label>설명<textarea required rows="3" value={hotelForm.description} onChange={(e) => setHotelForm({ ...hotelForm, description: e.target.value })} /></label><label>편의시설 <small>쉼표로 구분</small><input placeholder="Wi-Fi, 수영장, 조식" value={hotelForm.amenities} onChange={(e) => setHotelForm({ ...hotelForm, amenities: e.target.value })} /></label><label>이미지 URL <small>줄바꿈으로 구분</small><textarea rows="2" value={hotelForm.images} onChange={(e) => setHotelForm({ ...hotelForm, images: e.target.value })} /></label></div><button className="submit-button" disabled={busy} type="submit"><Plus size={17} /> {editingHotel ? '변경사항 저장' : '호텔 등록'}</button></form>
        <div className="inventory-list"><div className="inventory-title"><h2>등록 호텔</h2><span>{hotels.length}</span></div>{hotels.length === 0 && <div className="compact-empty">아직 호텔이 없습니다.</div>}{hotels.map((hotel) => <article className={`inventory-item ${selectedHotel?._id === hotel._id ? 'selected' : ''}`} key={hotel._id}><button className="inventory-main" type="button" onClick={() => loadRooms(hotel)}><span className="inventory-icon"><Building2 size={20} /></span><span><strong>{hotel.name}</strong><small>{hotel.region} · {hotel.minPrice == null ? '객실 없음' : `${hotel.minPrice.toLocaleString()}원부터`}</small></span></button><div className="item-actions"><button type="button" title="수정" onClick={() => startHotelEdit(hotel)}><Edit3 size={16} /></button><button type="button" title="삭제" onClick={() => removeHotel(hotel)}><Trash2 size={16} /></button></div></article>)}</div>
      </div>
      {selectedHotel && <section className="room-management"><div className="room-heading"><div><p className="eyebrow">ROOMS</p><h2>{selectedHotel.name} 객실</h2></div><span>{rooms.length}개 객실 유형</span></div><div className="admin-layout"><form className="management-form compact" onSubmit={submitRoom}><div className="form-title"><BedDouble size={20} /><div><h2>{editingRoom ? '객실 수정' : '새 객실 등록'}</h2><p>가격과 최대 수용 인원을 설정하세요.</p></div>{editingRoom && <button type="button" onClick={() => { setEditingRoom(null); setRoomForm(emptyRoom); }}><X size={18} /></button>}</div><div className="management-fields"><label>객실명<input required value={roomForm.name} onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })} /></label><label>설명<textarea rows="2" value={roomForm.description} onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })} /></label><div className="field-row three"><label>1박 가격<input required min="0" type="number" value={roomForm.pricePerNight} onChange={(e) => setRoomForm({ ...roomForm, pricePerNight: e.target.value })} /></label><label>성인<input required min="1" type="number" value={roomForm.adults} onChange={(e) => setRoomForm({ ...roomForm, adults: e.target.value })} /></label><label>아동<input required min="0" type="number" value={roomForm.children} onChange={(e) => setRoomForm({ ...roomForm, children: e.target.value })} /></label></div><label>보유 객실 수<input required min="1" type="number" value={roomForm.totalRooms} onChange={(e) => setRoomForm({ ...roomForm, totalRooms: e.target.value })} /></label><label>편의시설<input placeholder="킹베드, 욕조, 오션뷰" value={roomForm.amenities} onChange={(e) => setRoomForm({ ...roomForm, amenities: e.target.value })} /></label><label>이미지 URL<textarea rows="2" value={roomForm.images} onChange={(e) => setRoomForm({ ...roomForm, images: e.target.value })} /></label></div><button className="submit-button" disabled={busy} type="submit"><Plus size={17} /> {editingRoom ? '변경사항 저장' : '객실 등록'}</button></form><div className="room-list">{rooms.length === 0 && <div className="compact-empty">이 호텔에 객실을 등록해 주세요.</div>}{rooms.map((room) => <article className="room-admin-card" key={room._id}><div className="room-card-top"><span><BedDouble size={20} /></span><div><h3>{room.name}</h3><p>{room.description || '객실 설명 없음'}</p></div><div className="item-actions"><button type="button" onClick={() => startRoomEdit(room)}><Edit3 size={16} /></button><button type="button" onClick={() => removeRoom(room)}><Trash2 size={16} /></button></div></div><dl><div><dt>1박</dt><dd>{room.pricePerNight.toLocaleString()}원</dd></div><div><dt>수용</dt><dd>성인 {room.capacity.adults} · 아동 {room.capacity.children}</dd></div><div><dt>보유</dt><dd>{room.totalRooms}실</dd></div></dl></article>)}</div></div></section>}
    </section>
  );
}
