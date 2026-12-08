import { Router } from 'express';
import { authenticate, authorize } from '../../../common/middlewares/auth.middleware.js';
import * as controller from '../controllers/room.controller.js';
import { validateCreateRoom, validateUpdateRoom } from '../validators/room.validator.js';
import { checkAvailability } from '../../reservations/controllers/reservation.controller.js';
import { validateAvailability } from '../../reservations/validators/reservation.validator.js';

const router = Router();
router.get('/hotels/:hotelId/rooms', controller.listRooms);
router.post('/hotels/:hotelId/rooms', authenticate, authorize('admin'), validateCreateRoom, controller.createRoom);
router.get('/rooms/:roomId/availability', validateAvailability, checkAvailability);
router.get('/rooms/:roomId', controller.getRoom);
router.patch('/rooms/:roomId', authenticate, authorize('admin'), validateUpdateRoom, controller.updateRoom);
router.delete('/rooms/:roomId', authenticate, authorize('admin'), controller.deleteRoom);
export default router;
