// server/server.js
require('dotenv').config();

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const { issueCsrfToken } = require('./middleware/csrf');
const contactRoutes = require('./routes/contact');
const adminAuthRoutes = require('./routes/adminAuth');
const adminDataRoutes = require('./routes/adminData');

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Trust the first proxy hop (needed for correct req.ip when deployed behind
// nginx / a load balancer / Render / Railway etc.). Adjust if you have more hops.
app.set('trust proxy', 1);

// ---------- Core security headers ----------
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'fonts.googleapis.com'],
        fontSrc: ["'self'", 'fonts.gstatic.com'],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        // Restrict where the page may navigate (hash links stay on-page).
        navigateTo: ["'self'", 'https://www.linkedin.com', 'https://wa.me', 'mailto:'],
        upgradeInsecureRequests: NODE_ENV === 'production' ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);
app.use(helmet.referrerPolicy({ policy: 'no-referrer-when-downgrade' }));

// ---------- CORS: same-origin only by default ----------
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(
  cors({
    origin: allowedOrigins.length ? allowedOrigins : true,
    credentials: true,
  })
);

// ---------- Body parsing (size-limited to reduce DoS surface) ----------
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(cookieParser());
app.use(compression());

// ---------- Logging ----------
app.use(morgan(NODE_ENV === 'production' ? 'combined' : 'dev'));

// ---------- Global rate limit (defense in depth, on top of per-route limits) ----------
app.use(
  '/api',
  rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// ---------- CSRF token issuance ----------
app.get('/api/csrf-token', issueCsrfToken, (req, res) => {
  res.json({ csrfToken: res.locals.csrfToken });
});

// ---------- Routes ----------
app.use('/api', contactRoutes);
app.use('/api/admin', adminAuthRoutes);
app.use('/api/admin', adminDataRoutes);

// ---------- Static files ----------
app.use(
  express.static(path.join(__dirname, '..', 'public'), {
    index: 'index.html',
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    },
  })
);

// Admin SPA fallback (login + dashboard live under /admin)
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'admin', 'login.html'));
});
app.get('/admin/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'admin', 'dashboard.html'));
});

// ---------- 404 ----------
app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// ---------- Central error handler (never leak stack traces in prod) ----------
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: NODE_ENV === 'production' ? 'Internal server error.' : err.message,
  });
});

app.listen(PORT, () => {
  console.log(`Amanah website running on http://localhost:${PORT} [${NODE_ENV}]`);
});
