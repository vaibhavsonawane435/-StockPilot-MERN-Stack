import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { HttpError } from '../utils/http.js';

export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success)
    return next(
      new HttpError(
        400,
        result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
      )
    );
  req.body = result.data;
  next();
};
export async function authenticate(req, _res, next) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new HttpError(401, 'Authentication required');
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Invalid or expired session');
  }
  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, 'Account no longer exists');
  req.user = user;
  next();
}
export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Insufficient permissions'));
    next();
  };
export const validateId = (req, _res, next) => {
  if (!mongoose.isValidObjectId(req.params.id))
    return next(new HttpError(400, 'Invalid identifier'));
  next();
};
export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message;
  if (err.code === 11000) {
    status = 409;
    message = 'A record with this unique value already exists';
  }
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    status = 400;
    message = 'Invalid record data';
  }
  if (status >= 500) {
    console.error(err);
    message = 'Internal server error';
  }
  res.status(status).json({ success: false, message });
}
