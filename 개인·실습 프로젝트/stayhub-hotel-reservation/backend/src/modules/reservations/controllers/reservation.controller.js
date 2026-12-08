import { sendSuccess } from '../../../common/utils/api-response.js';
import { asyncHandler } from '../../../common/utils/async-handler.js';
import * as reservationService from '../services/reservation.service.js';

export const checkAvailability = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '예약 가능 여부를 조회했습니다.',
  data: { availability: await reservationService.checkAvailability(request.params.roomId, request.query, request.availabilityGuests) },
}));
export const createReservation = asyncHandler(async (request, response) => sendSuccess(response, {
  statusCode: 201, message: '예약이 완료되었습니다.',
  data: { reservation: await reservationService.createReservation(request.user._id, request.body) },
}));
export const listReservations = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '예약 목록을 조회했습니다.', data: await reservationService.listReservations(request.user, request.query),
}));
export const getReservation = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '예약 상세정보를 조회했습니다.', data: { reservation: await reservationService.getReservation(request.params.reservationId, request.user) },
}));
export const cancelReservation = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '예약을 취소했습니다.', data: { reservation: await reservationService.cancelReservation(request.params.reservationId, request.user) },
}));
export const checkInReservation = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '체크인 처리가 완료되었습니다.', data: { reservation: await reservationService.checkInReservation(request.params.reservationId, request.user) },
}));
export const checkOutReservation = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '체크아웃 처리가 완료되었습니다.', data: { reservation: await reservationService.checkOutReservation(request.params.reservationId, request.user) },
}));
