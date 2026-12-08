import { AppError } from '../../../common/errors/app-error.js';
import { Hotel } from '../../hotels/models/hotel.model.js';
import { Room } from '../models/room.model.js';

const cleanPayload = (payload) => {
  const cleaned = { ...payload };
  ['name', 'description'].forEach((field) => {
    if (payload[field] !== undefined) cleaned[field] = payload[field].trim();
  });
  ['images', 'amenities'].forEach((field) => {
    if (payload[field] !== undefined) cleaned[field] = payload[field].map((item) => item.trim()).filter(Boolean);
  });
  return cleaned;
};

const syncHotelMinPrice = async (hotelId) => {
  const cheapestRoom = await Room.findOne({ hotel: hotelId, isActive: true }).sort({ pricePerNight: 1 }).select('pricePerNight');
  await Hotel.findByIdAndUpdate(hotelId, { minPrice: cheapestRoom?.pricePerNight ?? null });
};

export const createRoom = async (hotelId, payload) => {
  const hotel = await Hotel.findOne({ _id: hotelId, isActive: true });
  if (!hotel) throw new AppError('호텔을 찾을 수 없습니다.', 404);
  const room = await Room.create({ ...cleanPayload(payload), hotel: hotelId });
  await syncHotelMinPrice(hotelId);
  return room;
};
export const listRooms = async (hotelId) => {
  const hotel = await Hotel.findOne({ _id: hotelId, isActive: true });
  if (!hotel) throw new AppError('호텔을 찾을 수 없습니다.', 404);
  return Room.find({ hotel: hotelId, isActive: true }).sort({ pricePerNight: 1 });
};
export const getRoom = async (roomId) => {
  const room = await Room.findOne({ _id: roomId, isActive: true }).populate('hotel', 'name region address');
  if (!room) throw new AppError('객실을 찾을 수 없습니다.', 404);
  return room;
};
export const updateRoom = async (roomId, payload) => {
  const room = await Room.findByIdAndUpdate(roomId, cleanPayload(payload), { new: true, runValidators: true });
  if (!room) throw new AppError('객실을 찾을 수 없습니다.', 404);
  await syncHotelMinPrice(room.hotel);
  return room;
};
export const deleteRoom = async (roomId) => {
  const room = await Room.findByIdAndUpdate(roomId, { isActive: false }, { new: true });
  if (!room) throw new AppError('객실을 찾을 수 없습니다.', 404);
  await syncHotelMinPrice(room.hotel);
};
