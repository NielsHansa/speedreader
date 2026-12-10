// Auth utilities — JWT + bcrypt, Muster familyapp
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { get } from '../db/database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'speed-reader-dev-secret-change-in-production';
if (!process.env.JWT_SECRET) {
  console.warn('[auth] JWT_SECRET not set — insecure dev fallback. Set JWT_SECRET in .env for production!');
}
const JWT_EXPIRES = '30d';

export function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password, hash) {
  return bcrypt.compareSync(password, hash);
}

export function generateToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );
}

export function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
  next();
}

export function adminRequired(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin permission required' });
  }
  next();
}

export function getUserById(id) {
  return get('SELECT * FROM users WHERE id = ?', [id]);
}
