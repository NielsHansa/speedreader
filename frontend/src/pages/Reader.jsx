import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api.js';
import { buildFrames, orpIndex } from '../rsvp.js';

const SIZES = [18, 24, 32, 42]; // 4 Stufen Schriftgröße
const SWIPE_THRESHOLD = 60; // px

export default function Reader() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [wpm, setWpm] = useState(300);
  const [fontSize, setFontSize] = useState(2);
  const [dyslexic, setDyslexic] = useState(false);
  const [theme, setTheme] = useState('light');
  const [playing, setPlaying] = useState(false);
  const [frame, setFrame] = useState(null);
  const [index, setIndex] = useState(0);
  const [percent, setPercent] = useState(0);

  const timerRef = useRef(null);
  const indexRef = useRef(0);
  const playingRef = useRef(false);
  const stateRef = useRef({}); // für Touch-Handler ohne Stale-Closures

  const { frames, sentenceStarts } = useMemo(() => {
    if (!item) return { frames: [], sentenceStarts: [] };
    return buildFrames(item.content, wpm);
  }, [item, wpm]);

  // Startposition: gespeicherte Wort-Position → Satzanfang (Kontext)
  useEffect(() => {
    api.getItem(id)
      .then(data => {
        setItem(data);
        setFontSize(data.font_size ?? 2);
        setDyslexic(!!data.use_dyslexic_font);
        setTheme(data.theme || 'light');
        const start = data.last_word_index || 0;
        indexRef.current = start;
        setIndex(start);
        setPercent(data.percent || 0);
        setWpm(data.per_item_wpm || 300);
      })
      .catch(() => navigate('/library'));
  }, [id, navigate]);

  useEffect(() => { stateRef.current.frames = frames; }, [frames]);
  useEffect(() => { stateRef.current.sentenceStarts = sentenceStarts; }, [sentenceStarts]);

  const clearTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  const show = useCallback((i) => {
    const f = frames[i];
    if (f) setFrame(f);
    indexRef.current = i;
    setIndex(i);
    setPercent(Math.round((i / Math.max(1, frames.length)) * 100));
  }, [frames]);

  const schedule = useCallback(() => {
    if (!playingRef.current) return;
    const i = indexRef.current;
    if (i >= frames.length) { finish(); return; }
    show(i);
    timerRef.current = setTimeout(() => {
      indexRef.current = i + 1;
      if (indexRef.current >= frames.length) finish();
      else schedule();
    }, frames[i].durationMs);
  }, [frames, show]);

  function finish() {
    playingRef.current = false;
    setPlaying(false);
    clearTimer();
    setPercent(100);
    setFrame(null);
    api.saveProgress(id, frames.length, 100).catch(console.error);
  }

  function stop() {
    playingRef.current = false;
    setPlaying(false);
    clearTimer();
    const i = Math.min(indexRef.current, frames.length - 1);
    const pct = Math.round((i / Math.max(1, frames.length)) * 100);
    api.saveProgress(id, i, pct).catch(console.error);
    setFrame(null);
  }

  function start(from = indexRef.current) {
    if (!frames.length) return;
    if (from >= frames.length) from = 0;
    indexRef.current = from;
    playingRef.current = true;
    setPlaying(true);
    schedule();
  }

  function togglePlay() {
    if (playingRef.current) {
      playingRef.current = false;
      setPlaying(false);
      clearTimer();
      // Fortschritt beim Pausieren sofort sichern
      const i = indexRef.current;
      const pct = Math.round((i / Math.max(1, frames.length)) * 100);
      api.saveProgress(id, i, pct).catch(console.error);
    } else {
      start();
    }
  }

  function sentenceStartOf(si) {
    const starts = stateRef.current.sentenceStarts || sentenceStarts;
    return starts?.[si] ?? 0;
  }

  function repeatSentence() {
    const f = frames[indexRef.current];
    if (!f) return;
    start(sentenceStartOf(f.sentenceIndex));
  }

  function prevSentence() {
    const f = frames[indexRef.current];
    const si = f?.sentenceIndex ?? 0;
    const target = si > 0 ? sentenceStartOf(si - 1) : 0;
    if (playingRef.current) { clearTimer(); start(target); }
    else show(target);
  }

  function nextSentence() {
    const f = frames[indexRef.current];
    if (!f) return;
    const target = sentenceStarts[f.sentenceIndex + 1];
    if (target === undefined) return;
    if (playingRef.current) { clearTimer(); start(target); }
    else show(target);
  }

  // WPM pro Eintrag persistieren (debounced)
  useEffect(() => {
    if (!item || wpm === (item.per_item_wpm || 300)) return;
    const tid = setTimeout(() =>
      api.updateItem(id, { per_item_wpm: wpm }).catch(console.error), 800);
    return () => clearTimeout(tid);
  }, [wpm, item, id]);

  // Cleanup
  useEffect(() => () => { playingRef.current = false; clearTimer(); }, []);

  // Tastatur: Space = Play/Pause, ←/→ = Satz, R = wiederholen, Esc = zurück
  useEffect(() => {
    function onKey(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      else if (e.code === 'ArrowLeft') prevSentence();
      else if (e.code === 'ArrowRight') nextSentence();
      else if (e.code === 'KeyR') repeatSentence();
      else if (e.code === 'Escape') navigate('/library');
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Touch: horizontaler Swipe = Satz vor/zurück, Tap = Play/Pause
  const touchX0 = useRef(null);
  function onTouchStart(e) { touchX0.current = e.touches[0].clientX; }
  function onTouchEnd(e) {
    const x0 = touchX0.current;
    touchX0.current = null;
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (dx <= -SWIPE_THRESHOLD) nextSentence();
    else if (dx >= SWIPE_THRESHOLD) prevSentence();
    else togglePlay();
  }

  // Theme auf <body>
  useEffect(() => {
    document.body.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  function renderWord(f) {
    const w = f.word;
    const o = orpIndex(w);
    return (
      <span className="rsvp-word" style={{ fontSize: SIZES[fontSize] }}>
        <span className="pre">{w.slice(0, o)}</span>
        <span className="orp">{w[o]}</span>
        <span className="post">{w.slice(o + 1)}</span>
      </span>
    );
  }

  if (!item) return <div className="reader-page">…</div>;

  return (
    <div className={`reader-page ${dyslexic ? 'dyslexic' : ''}`}>
      <header className="reader-header">
        <Link to="/library">← {t('library.title')}</Link>
        <h2 className="reader-title">{item.title}</h2>
        <button
          className="theme-btn" title="Theme wechseln"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >{theme === 'dark' ? '☀️' : '🌙'}</button>
      </header>

      <div className="rsvp-screen" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {frame ? renderWord(frame) : (
          <div className="rsvp-idle">
            <p>{t('reader.progress')}: {percent} %</p>
            <button onClick={() => start()}>{indexRef.current > 0 ? t('reader.resume') : t('reader.start')}</button>
          </div>
        )}
      </div>

      <div className="reader-controls">
        <button onClick={prevSentence} title={t('reader.prevSentence')}>⏪</button>
        <button onClick={repeatSentence} title={t('reader.repeatSentence')}>↻</button>
        <button onClick={togglePlay} className="play-btn">
          {playing ? `⏸ ${t('reader.pause')}` : `▶ ${t('reader.start')}`}
        </button>
        <button onClick={stop} title={t('reader.stop')}>⏹</button>
        <button onClick={nextSentence} title={t('reader.nextSentence')}>⏩</button>
      </div>

      <div className="progress-row">
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${percent}%` }} />
        </div>
        <span>{percent} %</span>
      </div>

      <div className="wpm-row">
        <label>{wpm} {t('reader.wpm')}</label>
        <input
          type="range" min="100" max="1200" step="25" value={wpm}
          onChange={e => setWpm(Number(e.target.value))}
        />
      </div>

      <details className="reader-settings">
        <summary>{t('reader.settings')}</summary>
        <label>
          {t('reader.fontSize')}
          <input
            type="range" min="0" max="3" step="1" value={fontSize}
            onChange={e => setFontSize(Number(e.target.value))}
          />
        </label>
        <label>
          <input type="checkbox" checked={dyslexic} onChange={e => setDyslexic(e.target.checked)} />
          {t('reader.dyslexicFont')}
        </label>
      </details>
    </div>
  );
}
