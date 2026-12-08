import mongoose from 'mongoose';

import { env } from './env.js';

export const connectDatabase = async () => {
  await mongoose.connect(env.mongodbUri, { dbName: env.dbName });
  console.log(`MongoDB 연결 완료: ${mongoose.connection.name}`);
};

export const disconnectDatabase = async () => {
  await mongoose.disconnect();
};
