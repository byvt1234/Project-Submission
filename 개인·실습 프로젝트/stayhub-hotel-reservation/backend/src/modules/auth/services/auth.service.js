import jwt from 'jsonwebtoken';

import { AppError } from '../../../common/errors/app-error.js';
import { env } from '../../../config/env.js';
import { User } from '../../users/models/user.model.js';

const createAccessToken = (user) =>
  jwt.sign(
    { role: user.role },
    env.jwtSecret,
    { subject: user.id, expiresIn: env.jwtExpiresIn },
  );

export const signup = async ({ name, email, password, phone }) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.exists({ email: normalizedEmail });

  if (existingUser) {
    throw new AppError('이미 가입된 이메일입니다.', 409, [
      { field: 'email', message: '이미 가입된 이메일입니다.' },
    ]);
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    phone: phone?.trim() || undefined,
  });

  return {
    user: user.toPublicJSON(),
    accessToken: createAccessToken(user),
  };
};

export const login = async ({ email, password }) => {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    '+password',
  );

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('이메일 또는 비밀번호가 올바르지 않습니다.', 401);
  }

  return {
    user: user.toPublicJSON(),
    accessToken: createAccessToken(user),
  };
};
