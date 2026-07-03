// server/routes/adminAuth.js
const express = require('express');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');

const { statements } = require('../db/database');
const { hashIp } = require('../utils/security');
const { issueSessionCookie, clearSessionCookie, requireAdmin } = require('../middleware/auth');
const { verifyCsrfToken } = require('../middleware/csrf');

const router = express.Router();

// Slow down brute-force attempts at the network layer too (in addition to the
// DB-backed lockout check below, which persists across restarts).
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' },
});

router.post(
  '/login',
  loginLimiter,
  verifyCsrfToken,
  [
    body('username').trim().isLength({ min: 3, max: 60 }).escape(),
    body('password').isLength({ min: 8, max: 200 }),
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: 'Invalid credentials format.' });
    }

    const { username, password } = req.body;
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const ipHash = hashIp(ip);

    // Persistent lockout: 15+ failed attempts from this IP in the last 15 min.
    const recentFailures = statements.recentFailedAttempts.get(ipHash).count;
    if (recentFailures >= 15) {
      return res.status(429).json({ error: 'Account temporarily locked due to repeated failed attempts.' });
    }

    const admin = statements.getAdminByUsername.get(username);

    // Always run bcrypt.compare (even on missing user) against a dummy hash to
    // avoid timing attacks that reveal whether a username exists.
    const hashToCheck = admin ? admin.password_hash : '$2a$12$C6UzMDM.H6dfI/f/IKcEeO/YfhAB5U.2Y2Q3g3aH8N9G3vFhVe1Nm';
    const passwordMatches = bcrypt.compareSync(password, hashToCheck);
    const success = Boolean(admin) && passwordMatches;

    statements.insertLoginAttempt.run(ipHash, username, success ? 1 : 0);

    if (!success) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    issueSessionCookie(res, { sub: admin.id, username: admin.username });
    return res.json({ success: true });
  }
);

router.post('/logout', (req, res) => {
  clearSessionCookie(res);
  res.json({ success: true });
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({ username: req.admin.username });
});

module.exports = router;
