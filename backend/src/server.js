// Speed Reader Backend Server
import express from 'express';
import dotenv from 'dotenv';
dotenv.config(); // liest backend/.env (JWT_SECRET)
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb } from './db/database.js';
import { initSchema } from './db/schema.js';
import authRouter from './routes/auth.js';
import itemsRouter from './routes/items.js';
import adminRouter from './routes/admin.js';
import settingsRouter from './routes/settings.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3100;
const HOST = process.env.HOST || '0.0.0.0'; // 0.0.0.0 = alle Interfaces (Tunnel/Heimnetz)

app.use(cors());
app.use(express.json({ limit: '60mb' }));

// API routes
app.use('/api/auth', authRouter);
app.use('/api/items', itemsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/settings', settingsRouter);
app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', app: 'speedreader', timestamp: new Date().toISOString() })
);

// Frontend static (dist aus dem Build)
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
app.use(express.static(frontendDist, {
  setHeaders: (res, filePath) => {
    // sw.js + registerSW.js: NIEMALS cachen (auch nicht via Cloudflare) — sonst klebt der alte Service Worker
    if (/(^|[\\/])(sw\.js|registerSW\.js|service-worker\.js)$/.test(filePath)) {
      res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      // KEIN Clear-Site-Data! Das löscht localStorage (Login-Token) bei jedem SW-Fetch.
    } else if (/\.(js|css|png|svg|ico|woff2?)$/.test(filePath)) {
      res.set('Cache-Control', 'public, max-age=31536000, immutable');
    } else {
      res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  },
}));
app.get('*', (_req, res) => {
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.join(frontendDist, 'index.html'));
});

await initDb();
initSchema();

app.listen(PORT, HOST, () => {
  console.log(`Speed Reader backend running on ${HOST}:${PORT}`);
});
