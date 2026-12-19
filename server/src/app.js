import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { router } from './routes/index.js';
import { errorHandler } from './middleware/index.js';
import { HttpError } from './utils/http.js';

export const app = express();
app.disable('x-powered-by');
const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (!Number.isInteger(proxyHops) || proxyHops < 0) {
  throw new Error('TRUST_PROXY_HOPS must be a nonnegative integer');
}
app.set('trust proxy', proxyHops);
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '32kb' }));
app.use(
  '/api',
  rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false })
);
app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api', router);
app.use((_req, _res, next) => next(new HttpError(404, 'Route not found')));
app.use(errorHandler);
