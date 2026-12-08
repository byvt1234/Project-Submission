import { Router } from 'express';

import { authenticate } from '../../../common/middlewares/auth.middleware.js';
import * as authController from '../controllers/auth.controller.js';
import { validateLogin, validateSignup } from '../validators/auth.validator.js';

const router = Router();

router.post('/signup', validateSignup, authController.signup);
router.post('/login', validateLogin, authController.login);
router.get('/me', authenticate, authController.getMe);
router.post('/logout', authenticate, authController.logout);

export default router;
