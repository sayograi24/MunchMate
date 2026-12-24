import { readFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { db } from '../database/connection.js';

// Server-owner operation only. Read a confirmed password from stdin, never argv.
try {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || process.stdin.isTTY) throw new Error('Provide an admin email and pipe a securely prompted password through stdin.');
  const password = readFileSync(0, 'utf8');
  const bytes = Buffer.byteLength(password, 'utf8');
  if (password.length < 14 || bytes > 72 || password.includes('\0')) {
    throw new Error('Use a password of at least 14 characters and at most 72 UTF-8 bytes.');
  }
  const hash = await bcrypt.hash(password, 12);
  const result = db.prepare(`UPDATE users SET password_hash = ?, token_version = token_version + 1,
    updated_at = CURRENT_TIMESTAMP WHERE email = ? AND is_active = 1
    AND role_id = (SELECT id FROM roles WHERE name = 'Admin')`).run(hash, email);
  if (result.changes !== 1) throw new Error('No active administrator matches that email.');
  console.log('Administrator password reset. Previous sessions invalidated; MFA unchanged.');
} finally {
  db.close();
}
