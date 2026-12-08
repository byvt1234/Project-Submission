import cors from 'cors';
import express from 'express';

import { errorHandler } from './common/middlewares/error.middleware.js';
import { notFound } from './common/middlewares/not-found.middleware.js';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';

const app = express();

app.disable('x-powered-by');
app.use(
  cors({
    origin: env.clientUrl,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.use('/api', apiRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
