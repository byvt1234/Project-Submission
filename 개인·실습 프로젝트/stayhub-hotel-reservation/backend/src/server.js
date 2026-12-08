import mongoose from 'mongoose';

import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env, validateEnv } from './config/env.js';

let server;

const startServer = async () => {
  try {
    validateEnv();
    await connectDatabase();

    server = app.listen(env.port, () => {
      console.log(`StayHub API 서버 실행: http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('서버 시작 실패:', error.message);
    process.exitCode = 1;
  }
};

const shutdown = async (signal) => {
  console.log(`${signal} 신호를 받아 서버를 종료합니다.`);

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  if (mongoose.connection.readyState !== 0) {
    await disconnectDatabase();
  }

  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
