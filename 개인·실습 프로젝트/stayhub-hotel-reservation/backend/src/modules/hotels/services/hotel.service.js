import { AppError } from '../../../common/errors/app-error.js';
import { escapeRegExp, getPagination } from '../../../common/utils/query.js';
import { Room } from '../../rooms/models/room.model.js';
import { Hotel } from '../models/hotel.model.js';

const cleanHotelPayload = (payload) => {
  const cleaned = { ...payload };
  ['name', 'region', 'address', 'description'].forEach((field) => {
    if (payload[field] !== undefined) cleaned[field] = payload[field].trim();
  });
  ['images', 'amenities'].forEach((field) => {
    if (payload[field] !== undefined) cleaned[field] = payload[field].map((item) => item.trim()).filter(Boolean);
  });
  return cleaned;
};

export const createHotel = (payload) => Hotel.create(cleanHotelPayload(payload));

export const listHotels = async (query) => {
  const { page, limit, skip } = getPagination(query);
  const filter = { isActive: true };
  if (query.region?.trim()) filter.region = new RegExp(escapeRegExp(query.region.trim()), 'i');
  if (query.name?.trim()) filter.name = new RegExp(escapeRegExp(query.name.trim()), 'i');

  const sortMap = {
    price_asc: { minPrice: 1, createdAt: -1 },
    price_desc: { minPrice: -1, createdAt: -1 },
    rating_desc: { averageRating: -1, createdAt: -1 },
    newest: { createdAt: -1 },
  };
  const sort = sortMap[query.sort] || sortMap.newest;
  const [hotels, total] = await Promise.all([
    Hotel.find(filter).sort(sort).skip(skip).limit(limit),
    Hotel.countDocuments(filter),
  ]);

  return { hotels, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

export const getHotel = async (hotelId) => {
  const hotel = await Hotel.findOne({ _id: hotelId, isActive: true });
  if (!hotel) throw new AppError('호텔을 찾을 수 없습니다.', 404);
  return hotel;
};

export const updateHotel = async (hotelId, payload) => {
  const hotel = await Hotel.findByIdAndUpdate(hotelId, cleanHotelPayload(payload), {
    new: true, runValidators: true,
  });
  if (!hotel) throw new AppError('호텔을 찾을 수 없습니다.', 404);
  return hotel;
};

export const deleteHotel = async (hotelId) => {
  const hotel = await Hotel.findByIdAndUpdate(hotelId, { isActive: false }, { new: true });
  if (!hotel) throw new AppError('호텔을 찾을 수 없습니다.', 404);
  await Room.updateMany({ hotel: hotelId }, { isActive: false });
};
