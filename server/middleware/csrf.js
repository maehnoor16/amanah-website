// server/middleware/csrf.js
// Double-submit cookie CSRF protection (no external deps, works with SPA/fetch forms).
// 1. GET /api/csrf-token sets a random token in a readable cookie.
// 2. The client reads that cookie and sends it back in the X-CSRF-Token header.
// 3. We verify the header matches the cookie before processing state-changing requests.

const crypto = require('crypto');

const CSRF_COOKIE = 'amanah_csrf';

function issueCsrfToken(req, res, next) {
  let token = req.cookies && req.cookies[CSRF_COOKIE];
  if (!token) {
    token = crypto.randomBytes(24).toString('hex');
    res.cookie(CSRF_COOKIE, token, {
      httpOnly: false, // must be readable by client JS to echo it back in the header
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
    });
  }
  res.locals.csrfToken = token;
  next();
}

function verifyCsrfToken(req, res, next) {
  const cookieToken = req.cookies && req.cookies[CSRF_COOKIE];
  const headerToken = req.get('X-CSRF-Token');

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token.' });
  }
  next();
}

module.exports = { issueCsrfToken, verifyCsrfToken, CSRF_COOKIE };
