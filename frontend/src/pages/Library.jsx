import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api.js';

export default function Library() {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [sort, setSort] = useState('last_read');
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [allTags, setAllTags] = useState([]);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (sort) params.set('sort', sort);
    const data = await api.listItems(`?${params}`);
    setItems(data);
    const tags = new Set();
    data.forEach(i => i.tags?.forEach(tg => tags.add(tg)));
    setAllTags([...tags]);
  }

  useEffect(() => { load().catch(console.error); }, [sort, search]);

  async function addUrl() {
    if (!url) return;
    setBusy(true); setError('');
    try {
      await api.addUrl(url);
      setUrl('');
      await load();
    } catch (err) {
      setError(t(`errors.${err.code || 'EXTRACTION_FAILED'}`, { defaultValue: err.message }));
    } finally {
      setBusy(false);
    }
  }

  // URL → kurzbares Anzeige-Titel (gleiche Logik wie Backend shortUrlTitle)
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

  function displayTitle(item) {
    if (item.type === 'url' && (!item.title || item.title === item.source_url)) {
      return urlDisplayTitle(item.source_url);
    }
    return item.title;
  }

  async function upload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setError('');
    try {
      await api.uploadFile(file);
      await load();
    } catch (err) {
      setError(t(`errors.${err.code || 'EXTRACTION_FAILED'}`, { defaultValue: err.message }));
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }

  async function remove(id) {
    if (!confirm(t('library.deleteConfirm'))) return;
    await api.deleteItem(id);
    await load();
  }

  // Bearbeiten: Titel + Tags inline
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTags, setEditTags] = useState('');

  function beginEdit(item) {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditTags((item.tags || []).join(', '));
  }

  async function saveEdit(id) {
    await api.updateItem(id, {
      title: editTitle,
      tags: editTags.split(',').map(x => x.trim()).filter(Boolean),
    });
    setEditingId(null);
    await load();
  }

  return (
    <div className="library-page">
      <header className="library-header">
        <h1>{t('library.title')}</h1>
        <select value={sort} onChange={e => setSort(e.target.value)}>
          <option value="last_read">{t('library.sort.last_read')}</option>
          <option value="title">{t('library.sort.title')}</option>
          <option value="created">{t('library.sort.created')}</option>
        </select>
      </header>

      <div className="add-row">
        <input
          type="url" placeholder={t('library.add.url')} value={url}
          onChange={e => setUrl(e.target.value)}
        />
        <button onClick={addUrl} disabled={busy || !url}>＋</button>
        <label className="upload-btn">
          {t('library.add.file')}
          <input type="file" accept=".pdf,.txt,.md" onChange={upload} hidden />
        </label>
      </div>
      {error && <p className="error">{error}</p>}

      <input
        type="search" className="search-input" placeholder={t('library.search')} value={search}
        onChange={e => setSearch(e.target.value)}
      />
      {allTags.length > 0 && (
        <div className="tag-filter">
          <button className={!tagFilter ? 'active' : ''} onClick={() => setTagFilter('')}>
            Alle
          </button>
          {allTags.map(tg => (
            <button
              key={tg} className={tagFilter === tg ? 'active' : ''}
              onClick={() => setTagFilter(tagFilter === tg ? '' : tg)}
            >{tg}</button>
          ))}
        </div>
      )}

      <ul className="item-list">
        {items
          .filter(i => !tagFilter || i.tags.includes(tagFilter))
          .map(item => (
            <li key={item.id}>
              {editingId === item.id ? (
                <div className="edit-row">
                  <input value={editTitle} onChange={e => setEditTitle(e.target.value)} />
                  <input value={editTags} onChange={e => setEditTags(e.target.value)} placeholder="Tags, kommagetrennt" />
                  <button onClick={() => saveEdit(item.id)}>✓</button>
                  <button onClick={() => setEditingId(null)}>✕</button>
                </div>
              ) : (
                <>
                  <Link to={`/read/${item.id}`} className="item-link">
                    <span className="item-title">{displayTitle(item)}</span>
                    <span className="item-meta">
                      {item.percent || 0} % · {item.word_count} Wörter · {item.type === 'url' ? '🔗' : '📄'}
                      {item.tags?.length ? ` · ${item.tags.join(', ')}` : ''}
                    </span>
                  </Link>
                  <div className="item-progress">
                    <div className="item-progress-bar" style={{ width: `${item.percent || 0}%` }} />
                  </div>
                  <span className="item-actions">
                    <button className="edit-btn" onClick={() => beginEdit(item)}>✎</button>
                    <button className="delete-btn" onClick={() => remove(item.id)}>🗑</button>
                  </span>
                </>
              )}
            </li>
          ))}
        {items.length === 0 && <li className="empty">{t('library.empty')}</li>}
      </ul>
    </div>
  );
}
