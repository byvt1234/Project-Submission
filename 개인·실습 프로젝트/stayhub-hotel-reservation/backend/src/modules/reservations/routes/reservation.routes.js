import { Router } from 'express';
import { authenticate } from '../../../common/middlewares/auth.middleware.js';
import * as controller from '../controllers/reservation.controller.js';
import { validateCreateReservation } from '../validators/reservation.validator.js';

const router = Router();
router.use(authenticate);
router.post('/', validateCreateReservation, controller.createReservation);
router.get('/', controller.listReservations);
router.get('/:reservationId', controller.getReservation);
router.patch('/:reservationId/cancel', controller.cancelReservation);
// 운영 환경에서는 체크인·체크아웃을 관리자에게만 허용할 때 아래 라우트를 사용합니다.
// router.patch('/:reservationId/check-in', authorize('admin'), controller.checkInReservation);
// router.patch('/:reservationId/check-out', authorize('admin'), controller.checkOutReservation);

// 시험용 정책: 로그인 사용자는 본인 예약을 처리하고, 관리자는 모든 예약을 처리합니다.
// 실제 소유권 검사는 서비스 계층에서 다시 수행합니다.
router.patch('/:reservationId/check-in', controller.checkInReservation);
router.patch('/:reservationId/check-out', controller.checkOutReservation);
export default router;
