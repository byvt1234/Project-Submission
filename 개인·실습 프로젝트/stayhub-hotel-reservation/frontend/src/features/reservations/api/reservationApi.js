import { apiFetch } from '../../../lib/api.js';

export const checkAvailability = (roomId, values) => {
  const params = new URLSearchParams(values);
  return apiFetch(`/rooms/${roomId}/availability?${params.toString()}`);
};
export const createReservation = (payload, token) => apiFetch('/reservations', { method: 'POST', body: payload, token });
export const listReservations = (token, status = '') => apiFetch(`/reservations${status ? `?status=${status}` : ''}`, { token });
export const getReservation = (reservationId, token) => apiFetch(`/reservations/${reservationId}`, { token });
export const cancelReservation = (reservationId, token) => apiFetch(`/reservations/${reservationId}/cancel`, { method: 'PATCH', token });
export const listAllReservations = (token) => apiFetch('/reservations?scope=all&limit=50', { token });
export const checkInReservation = (reservationId, token) => apiFetch(`/reservations/${reservationId}/check-in`, { method: 'PATCH', token });
export const checkOutReservation = (reservationId, token) => apiFetch(`/reservations/${reservationId}/check-out`, { method: 'PATCH', token });
