import { AppError } from '../../../common/errors/app-error.js';
import { getPagination } from '../../../common/utils/query.js';
import { Hotel } from '../../hotels/models/hotel.model.js';
import { Reservation } from '../../reservations/models/reservation.model.js';
import { Review } from '../models/review.model.js';

const recalculateHotelRating = async (hotelId) => {
  const [summary] = await Review.aggregate([
    { $match: { hotel: hotelId } },
    { $group: { _id: '$hotel', averageRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } },
  ]);
  await Hotel.findByIdAndUpdate(hotelId, {
    averageRating: summary ? Math.round(summary.averageRating * 10) / 10 : 0,
    reviewCount: summary?.reviewCount ?? 0,
  });
};

export const createReview = async (hotelId, userId, payload) => {
  const hotel = await Hotel.findOne({ _id: hotelId, isActive: true });
  if (!hotel) throw new AppError('호텔을 찾을 수 없습니다.', 404);
  const reservation = await Reservation.findOne({
    _id: payload.reservationId, user: userId, hotel: hotelId,
  });
  if (!reservation) throw new AppError('이 호텔을 예약한 내역을 찾을 수 없습니다.', 403);
  if (reservation.status === 'cancelled' || reservation.checkOut > new Date()) {
    throw new AppError('체크아웃이 완료된 예약만 후기를 작성할 수 있습니다.', 403);
  }
  if (reservation.status !== 'completed') {
    reservation.status = 'completed';
    await reservation.save();
  }
  if (await Review.exists({ reservation: reservation._id })) {
    throw new AppError('이 예약에는 이미 후기를 작성했습니다.', 409);
  }
  const review = await Review.create({
    user: userId, hotel: hotelId, reservation: reservation._id,
    rating: payload.rating, content: payload.content.trim(),
  });
  await recalculateHotelRating(hotel._id);
  return review.populate('user', 'name');
};

export const listReviews = async (hotelId, query) => {
  const { page, limit, skip } = getPagination(query);
  const sort = query.sort === 'rating_desc' ? { rating: -1, createdAt: -1 } : { createdAt: -1 };
  const [reviews, total] = await Promise.all([
    Review.find({ hotel: hotelId }).populate('user', 'name').sort(sort).skip(skip).limit(limit),
    Review.countDocuments({ hotel: hotelId }),
  ]);
  return { reviews, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
};

export const deleteReview = async (reviewId, userId) => {
  const review = await Review.findOneAndDelete({ _id: reviewId, user: userId });
  if (!review) throw new AppError('삭제할 본인 후기를 찾을 수 없습니다.', 404);
  await recalculateHotelRating(review.hotel);
};
