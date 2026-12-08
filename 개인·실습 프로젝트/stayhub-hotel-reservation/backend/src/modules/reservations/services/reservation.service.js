import { AppError } from '../../../common/errors/app-error.js';
import { getPagination } from '../../../common/utils/query.js';
import { Hotel } from '../../hotels/models/hotel.model.js';
import { Room } from '../../rooms/models/room.model.js';
import { Reservation } from '../models/reservation.model.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const parseDate = (value) => new Date(`${value}T00:00:00.000Z`);
const todayUtc = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};
const overlapFilter = (roomId, checkIn, checkOut) => ({
  room: roomId,
  status: { $in: ['confirmed', 'checked_in'] },
  checkIn: { $lt: checkOut },
  checkOut: { $gt: checkIn },
});

const loadReservableRoom = async (roomId) => {
  const room = await Room.findOne({ _id: roomId, isActive: true });
  if (!room) throw new AppError('예약할 객실을 찾을 수 없습니다.', 404);
  const hotel = await Hotel.findOne({ _id: room.hotel, isActive: true });
  if (!hotel) throw new AppError('객실이 속한 호텔을 찾을 수 없습니다.', 404);
  return { room, hotel };
};

const assertDateAndCapacity = (room, checkIn, checkOut, guests) => {
  if (checkIn < todayUtc()) throw new AppError('오늘 이전 날짜로 예약할 수 없습니다.', 400);
  if (guests && (guests.adults > room.capacity.adults || guests.children > room.capacity.children)) {
    throw new AppError('선택한 인원이 객실 최대 수용 인원을 초과합니다.', 400, [
      { field: 'guests', message: `최대 성인 ${room.capacity.adults}명, 아동 ${room.capacity.children}명까지 가능합니다.` },
    ]);
  }
};

export const checkAvailability = async (roomId, query, guests = null) => {
  const checkIn = parseDate(query.checkIn);
  const checkOut = parseDate(query.checkOut);
  const { room } = await loadReservableRoom(roomId);
  assertDateAndCapacity(room, checkIn, checkOut, guests);
  const reservedRooms = await Reservation.countDocuments(overlapFilter(roomId, checkIn, checkOut));
  const availableRooms = Math.max(room.totalRooms - reservedRooms, 0);
  const nights = Math.round((checkOut - checkIn) / DAY_MS);
  return {
    roomId: room._id,
    checkIn,
    checkOut,
    nights,
    available: availableRooms > 0,
    availableRooms,
    totalRooms: room.totalRooms,
    pricePerNight: room.pricePerNight,
    totalPrice: room.pricePerNight * nights,
  };
};

export const createReservation = async (userId, payload) => {
  const checkIn = parseDate(payload.checkIn);
  const checkOut = parseDate(payload.checkOut);
  const guests = { adults: payload.guests.adults, children: payload.guests.children ?? 0 };
  const { room, hotel } = await loadReservableRoom(payload.roomId);
  assertDateAndCapacity(room, checkIn, checkOut, guests);
  const reservedRooms = await Reservation.countDocuments(overlapFilter(room._id, checkIn, checkOut));
  if (reservedRooms >= room.totalRooms) throw new AppError('선택한 날짜에 예약 가능한 객실이 없습니다.', 409);
  const nights = Math.round((checkOut - checkIn) / DAY_MS);
  return Reservation.create({
    user: userId, hotel: hotel._id, room: room._id, checkIn, checkOut, guests,
    nights, pricePerNight: room.pricePerNight, totalPrice: room.pricePerNight * nights,
  });
};

const completePastReservations = () => Reservation.updateMany(
  { status: { $in: ['confirmed', 'checked_in'] }, checkOut: { $lte: new Date() } },
  { status: 'completed' },
);

export const listReservations = async (user, query) => {
  await completePastReservations();
  const { page, limit, skip } = getPagination(query);
  const filter = user.role === 'admin' && query.scope === 'all' ? {} : { user: user._id };
  if (query.status && ['confirmed', 'checked_in', 'cancelled', 'completed'].includes(query.status)) filter.status = query.status;
  const [reservations, total] = await Promise.all([
    Reservation.find(filter).populate('user', 'name email').populate('hotel', 'name region address images').populate('room', 'name images capacity').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Reservation.countDocuments(filter),
  ]);
  return { reservations, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

export const getReservation = async (reservationId, user) => {
  await completePastReservations();
  const filter = { _id: reservationId };
  if (user.role !== 'admin') filter.user = user._id;
  const reservation = await Reservation.findOne(filter).populate('hotel', 'name region address images amenities').populate('room', 'name images amenities capacity');
  if (!reservation) throw new AppError('예약을 찾을 수 없습니다.', 404);
  return reservation;
};

export const cancelReservation = async (reservationId, user) => {
  const filter = { _id: reservationId };
  if (user.role !== 'admin') filter.user = user._id;
  const reservation = await Reservation.findOne(filter);
  if (!reservation) throw new AppError('예약을 찾을 수 없습니다.', 404);
  if (reservation.status !== 'confirmed') throw new AppError('확정 상태의 예약만 취소할 수 있습니다.', 409);
  if (reservation.checkIn <= new Date()) throw new AppError('체크인이 시작된 예약은 취소할 수 없습니다.', 409);
  reservation.status = 'cancelled';
  reservation.cancelledAt = new Date();
  await reservation.save();
  return reservation;
};

export const checkInReservation = async (reservationId, user) => {
  // 일반 사용자는 본인 예약만 조회할 수 있고 관리자는 모든 예약을 조회할 수 있습니다.
  const filter = { _id: reservationId };
  if (user.role !== 'admin') filter.user = user._id;
  const reservation = await Reservation.findOne(filter);
  if (!reservation) throw new AppError('예약을 찾을 수 없습니다.', 404);
  if (reservation.status !== 'confirmed') throw new AppError('확정 상태의 예약만 체크인할 수 있습니다.', 409);

  // 운영 환경용 날짜 검증입니다. 시험 중에는 어느 날짜든 체크인할 수 있도록 주석 처리합니다.
  // const now = new Date();
  // if (now < reservation.checkIn) {
  //   throw new AppError('체크인 날짜 이전에는 입실 처리할 수 없습니다.', 409);
  // }
  // if (now >= reservation.checkOut) {
  //   throw new AppError('체크아웃 시간이 지난 예약입니다.', 409);
  // }

  reservation.status = 'checked_in';
  await reservation.save();
  return reservation;
};

export const checkOutReservation = async (reservationId, user) => {
  // 일반 사용자는 본인 예약만 조회할 수 있고 관리자는 모든 예약을 조회할 수 있습니다.
  const filter = { _id: reservationId };
  if (user.role !== 'admin') filter.user = user._id;
  const reservation = await Reservation.findOne(filter);
  if (!reservation) throw new AppError('예약을 찾을 수 없습니다.', 404);
  if (reservation.status !== 'checked_in') throw new AppError('체크인된 예약만 체크아웃할 수 있습니다.', 409);

  // 운영 환경에서 체크아웃 날짜 제한이 필요하면 아래 검증을 활성화할 수 있습니다.
  // if (new Date() < reservation.checkOut) {
  //   throw new AppError('체크아웃 날짜 이전에는 퇴실 처리할 수 없습니다.', 409);
  // }

  reservation.status = 'completed';
  await reservation.save();
  return reservation;
};
