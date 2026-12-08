import { apiFetch } from '../../../lib/api.js';

export const signup = (credentials) =>
  apiFetch('/auth/signup', { method: 'POST', body: credentials });

export const login = (credentials) =>
  apiFetch('/auth/login', { method: 'POST', body: credentials });

export const getMe = (token) => apiFetch('/auth/me', { token });

export const logout = (token) =>
  apiFetch('/auth/logout', { method: 'POST', token });
