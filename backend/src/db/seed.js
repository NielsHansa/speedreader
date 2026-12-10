// Seed: Admin-User anlegen (falls keine User existieren)
// Usage: node src/db/seed.js [admin-password]
import { v4 as uuidv4 } from 'uuid';
import { initDb } from './database.js';
import { initSchema } from './schema.js';
import { hashPassword } from '../middleware/auth.js';
import { get, run } from './database.js';

await initDb();
initSchema();

const existing = get('SELECT COUNT(*) as c FROM users');
if (existing.c > 0) {
  console.log('Users exist already — nothing to seed.');
} else {
  const password = process.argv[2] || process.env.SEED_ADMIN_PASSWORD || 'changeme';
  run('INSERT INTO users (id, username, password_hash, role, display_name) VALUES (?,?,?,?,?)',
    [uuidv4(), 'niels', hashPassword(password), 'admin', 'Niels']);
  console.log('Admin user "niels" created.');
}
