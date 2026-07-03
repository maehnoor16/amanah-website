// server/utils/seedAdmin.js
// Run with: npm run seed:admin -- <username> <password>
// Creates (or updates the password of) the admin account used to log into /admin.

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { statements } = require('../db/database');
const { db } = require('../db/database');

const [, , username, password] = process.argv;

if (!username || !password) {
  console.error('Usage: npm run seed:admin -- <username> <password>');
  process.exit(1);
}

if (password.length < 10) {
  console.error('Password must be at least 10 characters.');
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 12);

const existing = statements.getAdminByUsername.get(username);
if (existing) {
  db.prepare('UPDATE admins SET password_hash = ? WHERE username = ?').run(hash, username);
  console.log(`Updated password for existing admin "${username}".`);
} else {
  statements.insertAdmin.run(username, hash);
  console.log(`Created admin "${username}".`);
}

process.exit(0);
