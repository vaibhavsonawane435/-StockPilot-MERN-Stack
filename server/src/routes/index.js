import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as c from '../controllers/index.js';
import { authenticate, authorize, validate, validateId } from '../middleware/index.js';
import {
  registerSchema,
  loginSchema,
  productSchema,
  productUpdateSchema,
  categorySchema,
  movementSchema
} from '../validators/index.js';

export const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false
});
router.post('/auth/register', authLimiter, validate(registerSchema), c.register);
router.post('/auth/login', authLimiter, validate(loginSchema), c.login);
router.use(authenticate);
router.get('/auth/me', c.me);
router.get('/products', c.products);
router.post('/products', validate(productSchema), c.createProduct);
router.get('/products/:id', validateId, c.product);
router.put('/products/:id', validateId, validate(productUpdateSchema), c.updateProduct);
router.delete('/products/:id', authorize('admin'), validateId, c.deleteProduct);
router.get('/categories', c.categories);
router.post('/categories', validate(categorySchema), c.createCategory);
router.put('/categories/:id', validateId, validate(categorySchema), c.updateCategory);
router.delete('/categories/:id', authorize('admin'), validateId, c.deleteCategory);
router.post('/stock/in', validate(movementSchema), c.movement('STOCK_IN'));
router.post('/stock/out', validate(movementSchema), c.movement('STOCK_OUT'));
router.post('/stock/adjust', validate(movementSchema), c.movement('ADJUSTMENT'));
router.get('/stock/movements', c.history);
router.get('/dashboard/stats', c.stats);
router.get('/dashboard/charts', c.charts);
router.get('/dashboard/recent-activity', c.recent);
router.get('/dashboard/alerts', c.alerts);
router.get('/reports/inventory', c.report);
