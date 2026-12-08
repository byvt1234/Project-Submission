import { Router } from 'express';
import { authenticate } from '../../../common/middlewares/auth.middleware.js';
import * as controller from '../controllers/review.controller.js';
import { validateCreateReview } from '../validators/review.validator.js';

const router = Router();
router.get('/hotels/:hotelId/reviews', controller.listReviews);
router.post('/hotels/:hotelId/reviews', authenticate, validateCreateReview, controller.createReview);
router.delete('/reviews/:reviewId', authenticate, controller.deleteReview);
export default router;
