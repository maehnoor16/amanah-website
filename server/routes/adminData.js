// server/routes/adminData.js
const express = require('express');
const { body, query, param, validationResult } = require('express-validator');

const { statements } = require('../db/database');
const { requireAdmin } = require('../middleware/auth');
const { verifyCsrfToken } = require('../middleware/csrf');

const router = express.Router();

router.use(requireAdmin);

router.get(
  '/enquiries',
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('pageSize').optional().isInt({ min: 1, max: 100 }).toInt(),
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: 'Invalid query params.' });

    const page = req.query.page || 1;
    const pageSize = req.query.pageSize || 20;
    const offset = (page - 1) * pageSize;

    const rows = statements.listEnquiries.all(pageSize, offset);
    const total = statements.countEnquiries.get().count;

    res.json({ rows, total, page, pageSize });
  }
);

router.patch(
  '/enquiries/:id/status',
  verifyCsrfToken,
  [
    param('id').isInt({ min: 1 }).toInt(),
    body('status').isIn(['new', 'reviewed', 'archived']),
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: 'Invalid request.' });

    statements.updateEnquiryStatus.run(req.body.status, req.params.id);
    res.json({ success: true });
  }
);

module.exports = router;
