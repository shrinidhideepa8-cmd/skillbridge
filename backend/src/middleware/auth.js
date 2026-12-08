import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from './errors.js';

export const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role, name: user.name }, config.jwtSecret, { expiresIn: '7d' });

export const verifyToken = (token) => jwt.verify(token, config.jwtSecret);

function readUser(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  try {
    const payload = verifyToken(token);
    return { id: payload.sub, role: payload.role, name: payload.name };
  } catch {
    return null;
  }
}

export function requireAuth(req, _res, next) {
  const user = readUser(req);
  if (!user) return next(new HttpError(401, 'Please log in to continue'));
  req.user = user;
  next();
}

// Attaches req.user when a valid token is present, but never blocks
export function optionalAuth(req, _res, next) {
  req.user = readUser(req);
  next();
}

export const requireRole = (role) => (req, _res, next) => {
  if (req.user?.role !== role) return next(new HttpError(403, `Only ${role}s can do that`));
  next();
};
