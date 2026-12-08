import { apiFetch } from '../../../lib/api.js';

export const listRooms = (hotelId) => apiFetch(`/hotels/${hotelId}/rooms`);
export const getRoom = (roomId) => apiFetch(`/rooms/${roomId}`);
export const createRoom = (hotelId, payload, token) => apiFetch(`/hotels/${hotelId}/rooms`, { method: 'POST', body: payload, token });
export const updateRoom = (roomId, payload, token) => apiFetch(`/rooms/${roomId}`, { method: 'PATCH', body: payload, token });
export const deleteRoom = (roomId, token) => apiFetch(`/rooms/${roomId}`, { method: 'DELETE', token });
