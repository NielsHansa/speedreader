import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api.js';
import { buildFrames, orpIndex } from '../rsvp.js';

const SIZES = [18, 24, 32, 42]; // 4 Stufen Schriftgröße

export default function Reader() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [wpm, setWpm] = useState(300);
  const [fontSize, setFontSize] = useState(2);
  const [dyslexic, setDyslexic] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [frame, setFrame] = useState(null);
  const [index, setIndex] = useState(0);
  const [percent, setPercent] = useState(0);

  const timerRef = useRef(null);
  const indexRef = useRef(0);
  const playingRef = useRef(false);

  // Frames: Satzzeichen-Pausen via max(base, base+pause) — neu bei WPM-Änderung
  const { frames, sentenceStarts } = useMemo(() => {
    if (!item) return { frames: [], sentenceStarts: [] };
    return buildFrames(item.content, wpm);
  }, [item, wpm]);

  // Startposition: gespeicherte Wort-Position → Satzanfang
  useEffect(() => {
    api.getItem(id)
      .then(data => {
        setItem(data);
        const start = data.last_word_index || 0;
        indexRef.current = start;
        setIndex(start);
        setPercent(data.percent || 0);
        setWpm(data.per_item_wpm || 300);
      })
      .catch(() => navigate('/library'));
  }, [id, navigate]);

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
    if (i >= frames.length) { stop(true); return; }
    show(i);
    timerRef.current = setTimeout(() => {
      indexRef.current = i + 1;
      if (indexRef.current >= frames.length) {
        stop(true);
      } else {
        schedule();
      }
    }, frames[i].durationMs);
  }, [frames, show]);

  function stop(finished = false) {
    playingRef.current = false;
    setPlaying(false);
    clearTimer();
    // Fortschritt speichern: exakte Wort-Position
    const i = Math.min(indexRef.current, frames.length - 1);
    const pct = finished ? 100 : Math.round((i / Math.max(1, frames.length)) * 100);
    api.saveProgress(id, finished ? frames.length : i, pct).catch(console.error);
    if (finished) setFrame(null);
  }

  function start(from = indexRef.current) {
    if (!frames.length) return;
    if (from >= frames.length) from = 0;
    indexRef.current = from;
    playingRef.current = true;
    setPlaying(true);
    schedule();
  }

  function pause() {
    playingRef.current = false;
    setPlaying(false);
    clearTimer();
  }

  function togglePlay() {
    if (playingRef.current) pause();
    else start(indexRef.current);
  }

  function repeatSentence() {
    const f = frames[indexRef.current];
    if (!f) return;
    start(sentenceStarts[f.sentenceIndex] ?? 0);
  }

  function prevSentence() {
    const f = frames[indexRef.current];
    const si = f?.sentenceIndex ?? 0;
    const target = si > 0 ? sentenceStarts[si - 1] : 0;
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

  // WPM pro Eintrag speichern (überschreibt globales Default)
  useEffect(() => {
    if (item && wpm !== (item.per_item_wpm || 300)) {
      const tid = setTimeout(() =>
        api.updateItem(id, { per_item_wpm: wpm }).catch(console.error), 800);
      return () => clearTimeout(tid);
    }
  }, [wpm, item, id]);

  // Cleanup beim Verlassen
  useEffect(() => () => {
    playingRef.current = false;
    clearTimer();
  }, []);

  // Tastatur: Space = Pause, ← → = Satz, R = wiederholen
  useEffect(() => {
    function onKey(e) {
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      else if (e.code === 'ArrowLeft') prevSentence();
      else if (e.code === 'ArrowRight') nextSentence();
      else if (e.code === 'KeyR') repeatSentence();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!item) return <div className="reader-page">…</div>;

  // Wort mit ORP-Färbung rendern
  function renderWord(f) {
    if (!f) return null;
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

  return (
    <div className={`reader-page ${dyslexic ? 'dyslexic' : ''}`}>
      <header className="reader-header">
        <Link to="/library">← {t('library.title')}</Link>
        <h2 className="reader-title">{item.title}</h2>
      </header>

      {/* Fokus-Screen */}
      <div
        className="rsvp-screen"
        onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}
        onClick={onScreenClick}
      >
        {frame ? renderWord(frame) : (
          <div className="rsvp-idle">
            <p>{t('reader.progress')}: {percent} %</p>
            <button onClick={() => start()}>{indexRef.current > 0 ? t('reader.resume') : t('reader.start')}</button>
          </div>
        )}
      </div>

      {/* Steuerleiste */}
      <div className="reader-controls">
        <button onClick={prevSentence} title={t('reader.prevSentence')}>⏪</button>
        <button onClick={repeatSentence} title={t('reader.repeatSentence')}>↻</button>
        <button onClick={togglePlay} className="play-btn">
          {playing ? `⏸ ${t('reader.pause')}` : `▶ ${t('reader.start')}`}
        </button>
        <button onClick={() => stop(false)} title={t('reader.stop')}>⏹</button>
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

// Touch-Gesten: links = zurück, rechts = vor, Mitte = Play/Pause
function onTouchStart(e) { e.currentTarget._x0 = e.touches[0].clientX; }

function onTouchEnd(e) {
  const x0 = e.currentTarget._x0;
  const x1 = e.changedTouches[0].clientX;
  if (x0 == null) return;
  const dx = x1 - x0;
  if (Math.abs(dx) > 60) {
    if (dx < 0) {
      // Swipe links → Satz vor (wie "weiter")
      nextSentenceRef.current?.();
    } else {
      prevSentenceRef.current?.();
    }
  }
}

// Refs für Touch-Handler (React-Hook-Reihenfolge)
import { createRef } from 'react';
export const nextSentenceRef = { current: null };
export const prevSentenceRef = { current: null };

function onScreenClick(e) {
  // Tap Mitte: Toggle Play — aber nur wenn kein Swipe war
  togglePlayRef.current?.();
}
export const togglePlayRef = { current: null };
