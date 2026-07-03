// server/utils/security.js
const crypto = require('crypto');

// We never store raw IP addresses (privacy + security best practice).
// A salted one-way hash still lets us rate-limit/detect abuse patterns.
const IP_SALT = process.env.IP_HASH_SALT || 'change-me-in-.env';

function hashIp(ip) {
  return crypto.createHash('sha256').update(IP_SALT + '|' + ip).digest('hex');
}

// Strips control characters and trims; express-validator handles escaping/
// length limits on top of this at the route layer.
function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
}

module.exports = { hashIp, cleanText };
