// Admin-Routen: User-Verwaltung
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { get, all, run } from '../db/database.js';
import { authRequired, adminRequired, hashPassword } from '../middleware/auth.js';

const router = Router();
router.use(authRequired, adminRequired);

// Alle User listen
router.get('/users', (_req, res) => {
  res.json(all(
    'SELECT id, username, role, display_name, default_wpm, created_at FROM users ORDER BY created_at DESC'
  ));
});

// User direkt anlegen (ohne Invite)
router.post('/users', (req, res) => {
  const { username, password, display_name } = req.body || {};
  // Rolle ist NICHT wählbar: nur der Seed-Admin „niels" ist Admin; alle neu angelegten
  // und eingeladenen User sind immer 'user' (Anforderung 2026-12-10).
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  if (get('SELECT id FROM users WHERE username = ?', [username])) {
    return res.status(409).json({ error: 'Username already exists' });
  }
  const id = uuidv4();
  run('INSERT INTO users (id, username, password_hash, role, display_name) VALUES (?,?,?,?,?)',
    [id, username, hashPassword(password), 'user', display_name || username]);
  res.json(get('SELECT id, username, role, display_name FROM users WHERE id = ?', [id]));
});

// Passwort neu setzen (Reset-V1: via Admin)
router.patch('/users/:id/password', (req, res) => {
  const { password } = req.body || {};
  if (!password) return res.status(400).json({ error: 'Password required' });
  const user = get('SELECT id FROM users WHERE id = ?', [req.params.id]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  run('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?',
    [hashPassword(password), user.id]);
  res.json({ ok: true });
});

// User löschen (mit Daten)
router.delete('/users/:id', (req, res) => {
  const user = get('SELECT id FROM users WHERE id = ?', [req.params.id]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  run('DELETE FROM items WHERE user_id = ?', [user.id]);
  run('DELETE FROM users WHERE id = ?', [user.id]);
  res.json({ ok: true });
});

// Invites listen
router.get('/invites', (_req, res) => {
  res.json(all('SELECT * FROM invites ORDER BY created_at DESC LIMIT 50'));
});

// Invite widerrufen (offene Invite löschen — der Link wird unbrauchbar)
router.delete('/invites/:id', (req, res) => {
  const invite = get('SELECT id, used FROM invites WHERE id = ?', [req.params.id]);
  if (!invite) return res.status(404).json({ error: 'Invite not found' });
  if (invite.used) return res.status(400).json({ error: 'Invite already used' });
  run('DELETE FROM invites WHERE id = ?', [invite.id]);
  res.json({ ok: true });
});

export default router;
