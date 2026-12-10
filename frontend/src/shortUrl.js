// URL → kurzbares Anzeige-Titel (Host · Slug-Titel…), geteilt zwischen Library und Reader
export function shortUrlTitle(u) {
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

// Anzeige-Titel eines Items: URL-Items mit vollem-URL-Titel werden gekürzt
export function itemDisplayTitle(item) {
  if (item.type === 'url' && (!item.title || item.title === item.source_url)) {
    return shortUrlTitle(item.source_url);
  }
  return item.title;
}
