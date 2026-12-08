import { sendSuccess } from '../../../common/utils/api-response.js';
import { asyncHandler } from '../../../common/utils/async-handler.js';
import * as hotelService from '../services/hotel.service.js';

export const createHotel = asyncHandler(async (request, response) => sendSuccess(response, {
  statusCode: 201, message: '호텔을 등록했습니다.', data: { hotel: await hotelService.createHotel(request.body) },
}));
export const listHotels = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '호텔 목록을 조회했습니다.', data: await hotelService.listHotels(request.query),
}));
export const getHotel = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '호텔 상세정보를 조회했습니다.', data: { hotel: await hotelService.getHotel(request.params.hotelId) },
}));
export const updateHotel = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '호텔 정보를 수정했습니다.', data: { hotel: await hotelService.updateHotel(request.params.hotelId, request.body) },
}));
export const deleteHotel = asyncHandler(async (request, response) => {
  await hotelService.deleteHotel(request.params.hotelId);
  return sendSuccess(response, { message: '호텔을 삭제했습니다.' });
});
