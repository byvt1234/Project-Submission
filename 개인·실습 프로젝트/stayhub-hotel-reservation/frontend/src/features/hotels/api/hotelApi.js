import { apiFetch } from '../../../lib/api.js';

export const listHotels = (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) params.set(key, value);
  });
  return apiFetch(`/hotels?${params.toString()}`);
};
export const getHotel = (hotelId) => apiFetch(`/hotels/${hotelId}`);
export const createHotel = (payload, token) => apiFetch('/hotels', { method: 'POST', body: payload, token });
export const updateHotel = (hotelId, payload, token) => apiFetch(`/hotels/${hotelId}`, { method: 'PATCH', body: payload, token });
export const deleteHotel = (hotelId, token) => apiFetch(`/hotels/${hotelId}`, { method: 'DELETE', token });
