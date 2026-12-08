import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { validateEnv } from '../config/env.js';
import { User } from '../modules/users/models/user.model.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('사용법: npm run make-admin -- student@example.com');
  process.exit(1);
}

try {
  validateEnv();
  await connectDatabase();
  const user = await User.findOneAndUpdate({ email }, { role: 'admin' }, { new: true });
  if (!user) throw new Error('해당 이메일의 사용자를 찾을 수 없습니다.');
  console.log(`${user.email} 계정을 관리자로 변경했습니다.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) await disconnectDatabase();
}
