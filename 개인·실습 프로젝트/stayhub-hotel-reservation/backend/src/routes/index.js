import { Router } from 'express';

import { sendSuccess } from '../common/utils/api-response.js';
import authRoutes from '../modules/auth/routes/auth.routes.js';
import hotelRoutes from '../modules/hotels/routes/hotel.routes.js';
import roomRoutes from '../modules/rooms/routes/room.routes.js';
import reservationRoutes from '../modules/reservations/routes/reservation.routes.js';
import reviewRoutes from '../modules/reviews/routes/review.routes.js';

const router = Router();

router.get('/health', (request, response) =>
  sendSuccess(response, {
    message: 'StayHub API 서버가 정상 작동 중입니다.',
    data: { timestamp: new Date().toISOString() },
  }),
);

router.use('/auth', authRoutes);
router.use('/hotels', hotelRoutes);
router.use('/', roomRoutes);
router.use('/reservations', reservationRoutes);
router.use('/', reviewRoutes);

export default router;
