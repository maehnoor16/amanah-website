// server/middleware/auth.js
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not set. Copy .env.example to .env and set a strong secret.');
}

const COOKIE_NAME = 'amanah_admin_session';

function issueSessionCookie(res, payload) {
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '2h' });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,               // not readable by client-side JS -> mitigates XSS token theft
    secure: process.env.NODE_ENV === 'production', // HTTPS only in prod
    sameSite: 'strict',           // mitigates CSRF
    maxAge: 2 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

function requireAdmin(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token) return res.status(401).json({ error: 'Not authenticated.' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.admin = decoded;
    next();
  } catch (err) {
    clearSessionCookie(res);
    return res.status(401).json({ error: 'Session expired. Please log in again.' });
  }
}

module.exports = { issueSessionCookie, clearSessionCookie, requireAdmin, COOKIE_NAME };
