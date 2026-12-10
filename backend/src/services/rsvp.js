// RSVP-Kern: Text → Token-Sequenz mit ORP und Timing-Daten
// Eigenbau nach SPEC; Referenz: speeedy (MIT) für ORP-/Pause-Konzept.

const MIN_SPLIT_LENGTH = 13; // längere Wörter splitten (Silben-Splitting, siehe SPEC)
const MAX_WORD_LEN = 9;      // Ziel-Länge pro Split-Frame

// ORP nach Spritz-Heuristik: Position relativ zur Wortlänge
export function orpIndex(word) {
  const len = word.length;
  if (len <= 1) return 0;
  if (len <= 5) return 1;
  if (len <= 9) return 2;
  if (len <= 13) return 3;
  return 4;
}

// Lange Wörter in Frames splitten (mit Fortsetzungs-Indikator)
export function splitLongWord(word) {
  if (word.length <= MIN_SPLIT_LENGTH) return [word];
  const frames = [];
  for (let i = 0; i < word.length; i += MAX_WORD_LEN) {
    let chunk = word.slice(i, i + MAX_WORD_LEN);
    const isLast = i + MAX_WORD_LEN >= word.length;
    if (!isLast) chunk += '-';
    frames.push(chunk);
  }
  return frames;
}

// Pausen-Zuschlag in ms je Endzeichen (SPEC: Komma +40, Punkt +150)
export function punctuationPause(word) {
  if (!word) return 0;
  const last = word[word.length - 1];
  if (last === ',') return 40;
  if (/[.!?;:]/.test(last)) return 150;
  return 0;
}

export function isSentenceEnd(word) {
  if (!word) return false;
  return /[.!?]$/.test(word.replace(/["'\)\]»"']*,?$/, ''));
}

// Basisdauer pro Wort in ms bei gegebener WPM
export function wordDuration(wpm) {
  return Math.round(60000 / wpm);
}

// Text → Lesetoken-Liste
// Jeder Token: { word, sentenceEnd, sentenceIndex }
export function tokenize(text) {
  const tokens = [];
  const cleaned = text
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return tokens;

  const rawWords = cleaned.split(' ');
  let sentenceIndex = 0;

  for (const raw of rawWords) {
    if (!raw) continue;
    const frames = splitLongWord(raw);
    frames.forEach((word, fi) => {
      const lastFrame = fi === frames.length - 1;
      tokens.push({
        word,
        sentenceEnd: lastFrame && isSentenceEnd(raw) && fi === frames.length - 1,
        sentenceIndex,
        punctuation: lastFrame ? punctuationPause(raw) : 0,
      });
    });
    if (isSentenceEnd(raw)) sentenceIndex++;
  }
  return tokens;
}

// Token-Liste → Frames mit ORP und Dauer (für den Reader)
export function buildFrames(tokens, wpm) {
  const base = wordDuration(wpm);
  return tokens.map((t, index) => ({
    index,
    word: t.word,
    orp: orpIndex(t.word),
    durationMs: base + (t.punctuation || 0),
    sentenceIndex: t.sentenceIndex,
    sentenceEnd: !!t.sentenceEnd,
  }));
}

// Satz-Start-Index-Map für „Weiterlesen am Satzanfang" + Navigation
export function sentenceStartMap(tokens) {
  const map = [];
  for (let i = 0; i < tokens.length; i++) {
    const si = tokens[i].sentenceIndex;
    if (map[si] === undefined) map[si] = i;
  }
  return map;
}

export function analyzeText(text, wpm = 300) {
  const tokens = tokenize(text);
  return {
    tokens,
    frames: buildFrames(tokens, wpm),
    sentenceStarts: sentenceStartMap(tokens),
    wordCount: tokens.filter(t => !t.word.endsWith('-')).length,
  };
}
