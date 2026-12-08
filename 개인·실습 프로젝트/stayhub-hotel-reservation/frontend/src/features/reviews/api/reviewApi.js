import { apiFetch } from '../../../lib/api.js';

export const listReviews = (hotelId) => apiFetch(`/hotels/${hotelId}/reviews`);
export const createReview = (hotelId, payload, token) => apiFetch(`/hotels/${hotelId}/reviews`, { method: 'POST', body: payload, token });
export const deleteReview = (reviewId, token) => apiFetch(`/reviews/${reviewId}`, { method: 'DELETE', token });
