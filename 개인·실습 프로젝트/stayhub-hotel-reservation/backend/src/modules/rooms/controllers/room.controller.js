import { sendSuccess } from '../../../common/utils/api-response.js';
import { asyncHandler } from '../../../common/utils/async-handler.js';
import * as roomService from '../services/room.service.js';

export const createRoom = asyncHandler(async (request, response) => sendSuccess(response, {
  statusCode: 201, message: '객실을 등록했습니다.', data: { room: await roomService.createRoom(request.params.hotelId, request.body) },
}));
export const listRooms = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '객실 목록을 조회했습니다.', data: { rooms: await roomService.listRooms(request.params.hotelId) },
}));
export const getRoom = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '객실 정보를 조회했습니다.', data: { room: await roomService.getRoom(request.params.roomId) },
}));
export const updateRoom = asyncHandler(async (request, response) => sendSuccess(response, {
  message: '객실 정보를 수정했습니다.', data: { room: await roomService.updateRoom(request.params.roomId, request.body) },
}));
export const deleteRoom = asyncHandler(async (request, response) => {
  await roomService.deleteRoom(request.params.roomId);
  return sendSuccess(response, { message: '객실을 삭제했습니다.' });
});
