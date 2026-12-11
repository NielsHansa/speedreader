// Auth routes — login, me, invites
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { get, run } from '../db/database.js';
import {
  hashPassword, verifyPassword, generateToken,
  authRequired, adminRequired, getUserById,
} from '../middleware/auth.js';

const router = Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  const user = get('SELECT * FROM users WHERE username = ?', [username]);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = generateToken(user);
  res.json({
    token,
    user: {
      id: user.id, username: user.username, role: user.role,
      display_name: user.display_name, default_wpm: user.default_wpm,
      font_size: user.font_size, use_dyslexic_font: user.use_dyslexic_font,
      theme: user.theme,
    },
  });
});

router.get('/me', authRequired, (req, res) => {
  const user = getUserById(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({
    id: user.id, username: user.username, role: user.role,
    display_name: user.display_name, default_wpm: user.default_wpm,
    font_size: user.font_size, use_dyslexic_font: user.use_dyslexic_font,
    theme: user.theme,
  });
});

// Invite anlegen (Admin) — zurück kommt die Invite-URL
router.post('/invites', authRequired, adminRequired, (req, res) => {
  const { username } = req.body || {};
  if (!username) return res.status(400).json({ error: 'Username required' });
  const token = uuidv4();
  const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
  run('INSERT INTO invites (id, username, token, expires_at) VALUES (?,?,?,?)',
    [uuidv4(), username, token, expiresAt]);
  res.json({ username, token, expires_at: expiresAt });
});

// Invite-Info für die Registrierungs-Seite (Username anzeigen, ohne Token zu verbrauchen)
router.get('/invite-info', (req, res) => {
  const { token } = req.query || {};
  if (!token) return res.status(400).json({ error: 'Token required' });
  const invite = get('SELECT username, expires_at, used FROM invites WHERE token = ?', [token]);
  if (!invite || invite.used) return res.status(404).json({ error: 'Invalid or used invite' });
  if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
    return res.status(404).json({ error: 'Invite expired' });
  }
  res.json({ username: invite.username });
});

// Invite einlösen (registrieren via Invite-URL)
router.post('/register', (req, res) => {
  const { token, password } = req.body || {};
  if (!token || !password) {
    return res.status(400).json({ error: 'Token and password required' });
  }
  const invite = get('SELECT * FROM invites WHERE token = ? AND used = 0', [token]);
  if (!invite) return res.status(400).json({ error: 'Invalid or used invite' });
  if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
    return res.status(400).json({ error: 'Invite expired' });
  }
  const existing = get('SELECT id FROM users WHERE username = ?', [invite.username]);
  if (existing) return res.status(409).json({ error: 'Username already exists' });

  const id = uuidv4();
  run('INSERT INTO users (id, username, password_hash, role) VALUES (?,?,?,?)',
    [id, invite.username, hashPassword(password), 'user']);
  run('UPDATE invites SET used = 1, used_by = ? WHERE id = ?', [id, invite.id]);
  const user = get('SELECT * FROM users WHERE id = ?', [id]);
  res.json({ token: generateToken(user), user: { id, username: invite.username, role: 'user' } });
});

export default router;
