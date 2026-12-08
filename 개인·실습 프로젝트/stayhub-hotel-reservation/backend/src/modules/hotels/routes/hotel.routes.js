import { Router } from 'express';
import { authenticate, authorize } from '../../../common/middlewares/auth.middleware.js';
import * as controller from '../controllers/hotel.controller.js';
import { validateCreateHotel, validateUpdateHotel } from '../validators/hotel.validator.js';

const router = Router();
router.get('/', controller.listHotels);
router.get('/:hotelId', controller.getHotel);
router.post('/', authenticate, authorize('admin'), validateCreateHotel, controller.createHotel);
router.patch('/:hotelId', authenticate, authorize('admin'), validateUpdateHotel, controller.updateHotel);
router.delete('/:hotelId', authenticate, authorize('admin'), controller.deleteHotel);
export default router;
