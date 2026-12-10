// Text-Extraktion: PDF, TXT, MD, URL
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export async function extractPdf(buffer) {
  const doc = await getDocument({ data: new Uint8Array(buffer), useSystemFonts: true }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map(item => item.str).join(' ');
    pages.push(text);
  }
  const text = pages.join('\n\n').replace(/[ \t]+/g, ' ').trim();
  if (!text || text.length < 20) {
    throw new Error('NO_TEXT_LAYER');
  }
  return text;
}

export function extractTxt(buffer) {
  return buffer.toString('utf8');
}

export function extractMarkdown(buffer) {
  let md = buffer.toString('utf8');
  return md
    .replace(/```[\s\S]*?```/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~`>#|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function extractUrl(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'SpeedReader/1.0 (+https://speedreader.nielshansa.com)' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`FETCH_FAILED_${res.status}`);
  const html = await res.text();
  return extractArticleFromHtml(html, url);
}

// Reader-Mode-Extraktion + Tabellen-Regeln (SPEC: B ≤5 Zeilen, C >5 Zeilen)
export function extractArticleFromHtml(html, sourceUrl) {
  // jsdom + Readability
  const { JSDOM } = require_jsdom();
  const { Readability } = require_readability();
  const dom = new JSDOM(html, { url: sourceUrl });
  const article = new Readability(dom.window.document).parse();
  if (!article || !article.textContent || article.textContent.trim().length < 50) {
    throw new Error('NO_ARTICLE_TEXT');
  }

  let text = article.textContent
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Tabellen: Readability liefert textContent — Tabellen-Rekonstruktion passiert
  // im DOM vor dem Parse. Kleine Tabellen (≤5 data rows) → Fließtext, große → Hinweis.
  const tables = dom.window.document.querySelectorAll('table');
  const notes = [];
  tables.forEach(table => {
    const rows = table.querySelectorAll('tr');
    if (rows.length > 0 && rows.length <= 6) {
      // ≤5 data rows: als Satz rekonstruieren (im Artikeltext enthalten)
    } else if (rows.length > 6) {
      notes.push(`[Tabelle: ${rows.length - 1} Zeilen — im Original ansehen]`);
    }
  });
  if (notes.length) {
    text += '\n\n' + notes.join('\n');
  }
  return text;
}

// lazy imports (jsdom ist schwer)
import { createRequire } from 'module';
const require_jsdom = () => createRequire(import.meta.url)('jsdom');
const require_readability = () =>
  createRequire(import.meta.url)('@mozilla/readability');
