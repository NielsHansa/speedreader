// RSVP-Engine (Client-Seite) — nutzt dieselbe Frame-Logik wie das Backend.
// Kopie der Kernfunktionen, damit keine Server-Roundtrips beim Lesen nötig sind.

const MIN_SPLIT_LENGTH = 13;
const MAX_WORD_LEN = 9;

export function orpIndex(word) {
  const len = word.length;
  if (len <= 1) return 0;
  if (len <= 5) return 1;
  if (len <= 9) return 2;
  if (len <= 13) return 3;
  return 4;
}

export function splitLongWord(word) {
  if (word.length <= MIN_SPLIT_LENGTH) return [word];
  const frames = [];
  for (let i = 0; i < word.length; i += MAX_WORD_LEN) {
    let chunk = word.slice(i, i + MAX_WORD_LEN);
    if (i + MAX_WORD_LEN < word.length) chunk += '-';
    frames.push(chunk);
  }
  return frames;
}

export function punctuationPause(word) {
  if (!word) return 0;
  const last = word[word.length - 1];
  if (last === ',') return 40;
  if (/[.!?;:]/.test(last)) return 150;
  return 0;
}

export function isSentenceEnd(word) {
  return !!word && /[.!?]$/.test(word.replace(/["'\)\]»"']*,?$/, ''));
}

export function buildFrames(text, wpm) {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return { frames: [], sentenceStarts: [], wordCount: 0 };
  const base = Math.round(60000 / wpm);
  const frames = [];
  let sentenceIndex = 0;
  const sentenceStarts = [0];
  for (const raw of cleaned.split(' ')) {
    if (!raw) continue;
    const parts = splitLongWord(raw);
    parts.forEach((word, fi) => {
      if (fi === 0 && sentenceStarts[sentenceIndex] === undefined) {
        sentenceStarts[sentenceIndex] = frames.length;
      }
      frames.push({
        word,
        orp: orpIndex(word),
        durationMs: base + (fi === parts.length - 1 ? punctuationPause(raw) : 0),
        sentenceIndex,
        sentenceEnd: fi === parts.length - 1 && isSentenceEnd(raw),
      });
    });
    if (isSentenceEnd(raw)) {
      sentenceIndex++;
      sentenceStarts[sentenceIndex] = frames.length;
    }
  }
  return { frames, sentenceStarts, wordCount: frames.length };
}

// Reader mit Start/Pause/Stop, WPM live, Satz-Navigation
export function createReader({ frames, sentenceStarts, onFrame, onEnd }) {
  let index = 0;
  let playing = false;
  let timer = null;

  function show() {
    onFrame(frames[index], index, frames.length);
  }

  function schedule() {
    if (!playing || index >= frames.length) {
      if (index >= frames.length && onEnd) onEnd();
      return;
    }
    show();
    timer = setTimeout(() => {
      index++;
      if (index >= frames.length) {
        playing = false;
        onEnd?.();
      } else {
        schedule();
      }
    }, frames[index].durationMs);
  }

  return {
    start(fromIndex = index) {
      index = Math.min(Math.max(0, fromIndex), frames.length - 1);
      if (playing) return;
      playing = true;
      schedule();
    },
    pause() {
      playing = false;
      if (timer) clearTimeout(timer);
      timer = null;
    },
    isPlaying() { return playing; },
    currentIndex() { return index; },
    seek(i) {
      index = Math.min(Math.max(0, i), frames.length - 1);
      if (playing) { this.pause(); this.start(index); }
      else show();
    },
    repeatSentence() {
      const si = frames[index]?.sentenceIndex ?? 0;
      const start = sentenceStarts[si] ?? 0;
      if (playing) { this.pause(); this.start(start); }
      else { index = start; show(); }
    },
    prevSentence() {
      const si = frames[index]?.sentenceIndex ?? 0;
      const target = si > 0 ? sentenceStarts[si - 1] : 0;
      if (playing) { this.pause(); this.start(target); }
      else { index = target; show(); }
    },
    nextSentence() {
      const si = frames[index]?.sentenceIndex ?? 0;
      const target = sentenceStarts[si + 1];
      if (target === undefined) return;
      if (playing) { this.pause(); this.start(target); }
      else { index = target; show(); }
    },
    // bei WPM-Wechsel Frames neu berechnen (Dauer), Position halten
    rebuild(wpm) {
      const { frames: nf, sentenceStarts: ns } =
        buildFramesRaw(frames, sentenceStarts, wpm);
      return { frames: nf, sentenceStarts: ns };
    },
  };
}

// Dauer aus bestehender Frames-Liste neu skalieren (WPM-Änderung live)
function buildFramesRaw(oldFrames, oldStarts, wpm) {
  const base = Math.round(60000 / wpm);
  const frames = oldFrames.map(f => ({
    ...f,
    durationMs: base + (f.durationMs - Math.round(60000 / 300) > 0 ? f.durationMs - Math.round(60000 / 300) : 0),
  }));
  return { frames, sentenceStarts: oldStarts };
}
