// server/routes/contact.js
const express = require('express');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');

const { statements } = require('../db/database');
const { hashIp, cleanText } = require('../utils/security');
const { verifyCsrfToken } = require('../middleware/csrf');

const router = express.Router();

// Max 5 enquiry submissions per IP per 15 minutes.
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many enquiries submitted. Please try again later.' },
});

const PROJECT_TYPES = ['Hotel', 'Office', 'Retail', 'Commercial', 'Hospital', 'Mixed-Use', 'Other'];

// Note: we intentionally do NOT HTML-escape at write-time. Escaping here and
// again at render-time would double-encode text (an apostrophe in a name
// would display mangled). SQL injection is already impossible because every
// query is parameterized (see server/db/database.js); the admin dashboard
// escapes on output when it injects values into HTML.
const validators = [
  body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Full name is required.'),
  body('company').optional({ checkFalsy: true }).trim().isLength({ max: 150 }),
  body('email').trim().isEmail().withMessage('A valid email is required.').normalizeEmail().isLength({ max: 180 }),
  body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 40 }).matches(/^[0-9+\-\s()]*$/).withMessage('Invalid phone number.'),
  body('projectType').optional({ checkFalsy: true }).trim().isIn(PROJECT_TYPES).withMessage('Invalid project type.'),
  body('message').trim().isLength({ min: 10, max: 4000 }).withMessage('Message must be between 10 and 4000 characters.'),
  // Honeypot field: real users never fill this (it's visually hidden). Bots often do.
  body('website').optional({ checkFalsy: true }).isEmpty().withMessage('Spam detected.'),
];

router.post('/contact', contactLimiter, verifyCsrfToken, validators, (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed.', details: errors.array().map(e => e.msg) });
  }

  const { fullName, company, email, phone, projectType, message } = req.body;
  const ip = req.ip || req.socket.remoteAddress || 'unknown';

  try {
    statements.insertEnquiry.run(
      cleanText(fullName),
      cleanText(company || ''),
      cleanText(email),
      cleanText(phone || ''),
      cleanText(projectType || ''),
      cleanText(message),
      hashIp(ip),
      cleanText((req.get('User-Agent') || '').slice(0, 250))
    );

    return res.status(201).json({ success: true, message: 'Thank you — we aim to respond within one working day.' });
  } catch (err) {
    req.log?.error?.(err);
    return res.status(500).json({ error: 'Something went wrong. Please try again shortly.' });
  }
});

module.exports = router;
