import jwt from 'jsonwebtoken';
import { createHash, timingSafeEqual } from 'node:crypto';
import { User } from '../models/index.js';
import { HttpError } from '../utils/http.js';

function session(user) {
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    subject: String(user._id),
    expiresIn: '8h',
    algorithm: 'HS256'
  });
  return { token, user: { id: user._id, name: user.name, email: user.email, role: user.role } };
}
export async function register({ registrationCode, ...data }) {
  const requiredCode = process.env.REGISTRATION_CODE;
  if (requiredCode) {
    const digest = (value) =>
      createHash('sha256')
        .update(value || '')
        .digest();
    if (!timingSafeEqual(digest(registrationCode), digest(requiredCode))) {
      throw new HttpError(403, 'Invalid workspace registration code');
    }
  }
  const user = await User.create(data);
  return session(user);
}
export async function login({ email, password }) {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password)))
    throw new HttpError(401, 'Invalid email or password');
  return session(user);
}
