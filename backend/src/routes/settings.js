// User-Settings speichern (WPM-Default, Font-Größe, Dyslexie, Theme)
import { Router } from 'express';
import { get, run } from '../db/database.js';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

router.patch('/', (req, res) => {
  const user = get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { default_wpm, font_size, use_dyslexic_font, theme } = req.body || {};
  run(
    `UPDATE users SET
      default_wpm = ?, font_size = ?, use_dyslexic_font = ?, theme = ?,
      updated_at = datetime('now')
     WHERE id = ?`,
    [
      default_wpm ?? user.default_wpm,
      font_size ?? user.font_size,
      use_dyslexic_font !== undefined ? (use_dyslexic_font ? 1 : 0) : user.use_dyslexic_font,
      theme ?? user.theme,
      user.id,
    ]
  );
  const u = get('SELECT id, username, role, display_name, default_wpm, font_size, use_dyslexic_font, theme FROM users WHERE id = ?', [user.id]);
  res.json(u);
});

export default router;
