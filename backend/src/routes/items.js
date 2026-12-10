// Bibliothek-Routen: Items CRUD + Upload + Fortschritt
import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { get, all, run } from '../db/database.js';
import { authRequired } from '../middleware/auth.js';
import { analyzeText } from '../services/rsvp.js';
import { extractPdf, extractTxt, extractMarkdown, extractUrl } from '../services/extract.js';

const router = Router();
router.use(authRequired);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // PDF 50 MB (TXT/MD prüfen wir manuell auf 10 MB)
});

function serializeItem(row) {
  return { ...row, tags: JSON.parse(row.tags || '[]') };
}

// Liste (sortiert, gefiltert)
router.get('/', (req, res) => {
  const { sort = 'last_read', tag, search } = req.query;
  let sql = 'SELECT * FROM items WHERE user_id = ?';
  const params = [req.user.id];
  if (search) {
    sql += ' AND title LIKE ?';
    params.push(`%${search}%`);
  }
  const order = sort === 'title' ? 'title COLLATE NOCASE ASC'
    : sort === 'created' ? 'created_at DESC'
    : 'COALESCE(last_read_at, created_at) DESC';
  sql += ` ORDER BY ${order}`;
  let items = all(sql, params).map(serializeItem);
  if (tag) items = items.filter(i => i.tags.includes(tag));
  res.json(items);
});

// Detail
router.get('/:id', (req, res) => {
  const item = get('SELECT * FROM items WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(serializeItem(item));
});

// URL hinzufügen — ohne Titel: gekürzte URL als Name (Host + Pfadanfang …)
function shortUrlTitle(u) {
  try {
    const parsed = new URL(u);
    const host = parsed.hostname.replace(/^www\./, '');
    const GENERIC = new Set(['wiki','wikipedia','news','article','artikel','p','item','post','entry','view','page','story','id','index.php','show','thread']);
    const segs = parsed.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    let seg = segs.find(s => !GENERIC.has(s.toLowerCase()) && !/\.(php|html?|aspx)$/.test(s)) || '';
    if (seg) seg = seg.replace(/[-_]+/g, ' ').replace(/\.\w+$/, '');
    const shown = seg.length > 28 ? seg.slice(0, 28) + '…' : seg;
    return shown ? `${host} · ${shown}` : host;
  } catch { return u; }
}

// URL hinzufügen
router.post('/url', async (req, res) => {
  const { url, title, tags } = req.body || {};
  if (!url) return res.status(400).json({ error: 'URL required' });
  try {
    const text = await extractUrl(url);
    const analysis = analyzeText(text);
    const id = uuidv4();
    run(
      'INSERT INTO items (id, user_id, type, title, tags, source_url, content, word_count) VALUES (?,?,?,?,?,?,?,?)',
      [id, req.user.id, 'url', title || shortUrlTitle(url), JSON.stringify(tags || []), url, text, analysis.wordCount]
    );
    res.json(serializeItem(get('SELECT * FROM items WHERE id = ?', [id])));
  } catch (err) {
    const code = err.message || 'EXTRACTION_FAILED';
    res.status(422).json({ error: code });
  }
});

// Datei hochladen (PDF/TXT/MD)
router.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File required' });
  const { originalname, mimetype, size, buffer } = req.file;
  const ext = (originalname.split('.').pop() || '').toLowerCase();
  const isPdf = ext === 'pdf' || mimetype === 'application/pdf';
  const isTxt = ext === 'txt' || mimetype === 'text/plain';
  const isMd = ext === 'md' || ext === 'markdown';

  if (!isPdf && !isTxt && !isMd) {
    return res.status(415).json({ error: 'UNSUPPORTED_TYPE' });
  }
  if (isPdf && size > 50 * 1024 * 1024) return res.status(413).json({ error: 'FILE_TOO_LARGE' });
  if ((isTxt || isMd) && size > 10 * 1024 * 1024) return res.status(413).json({ error: 'FILE_TOO_LARGE' });

  try {
    const text = isPdf ? await extractPdf(buffer)
      : isMd ? extractMarkdown(buffer)
      : extractTxt(buffer);
    const analysis = analyzeText(text);
    const id = uuidv4();
    const title = req.body?.title || originalname.replace(/\.[^.]+$/, '');
    run(
      'INSERT INTO items (id, user_id, type, title, tags, content, word_count) VALUES (?,?,?,?,?,?,?)',
      [id, req.user.id, 'file', title, JSON.stringify((req.body?.tags || '').split(',').map(t => t.trim()).filter(Boolean)), text, analysis.wordCount]
    );
    res.json(serializeItem(get('SELECT * FROM items WHERE id = ?', [id])));
  } catch (err) {
    if (err.message === 'NO_TEXT_LAYER') {
      return res.status(422).json({ error: 'NO_TEXT_LAYER' });
    }
    res.status(500).json({ error: 'EXTRACTION_FAILED' });
  }
});

// Metadaten bearbeiten
router.patch('/:id', (req, res) => {
  const item = get('SELECT * FROM items WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  const { title, tags, per_item_wpm } = req.body || {};
  run(
    `UPDATE items SET
      title = ?, tags = ?, per_item_wpm = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [
      title ?? item.title,
      tags !== undefined ? JSON.stringify(tags) : item.tags,
      per_item_wpm ?? item.per_item_wpm,
      item.id,
    ]
  );
  res.json(serializeItem(get('SELECT * FROM items WHERE id = ?', [item.id])));
});

// Fortschritt speichern (exakte Wort-Position)
router.post('/:id/progress', (req, res) => {
  const item = get('SELECT * FROM items WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  const { last_word_index, percent } = req.body || {};
  if (typeof last_word_index !== 'number' || typeof percent !== 'number') {
    return res.status(400).json({ error: 'last_word_index and percent required' });
  }
  run(
    `UPDATE items SET last_word_index = ?, percent = ?, last_read_at = datetime('now') WHERE id = ?`,
    [Math.max(0, Math.round(last_word_index)), Math.min(100, Math.max(0, Math.round(percent))), item.id]
  );
  res.json({ ok: true });
});

// Löschen
router.delete('/:id', (req, res) => {
  const item = get('SELECT * FROM items WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  run('DELETE FROM items WHERE id = ?', [item.id]);
  res.json({ ok: true });
});

export default router;
