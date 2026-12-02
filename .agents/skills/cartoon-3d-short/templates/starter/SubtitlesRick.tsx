/**
 * Rick-2026 Clean Kinetic Subtitles Component (ZERO dark opaque pill boxes, ZERO top HUD clutter).
 *   - Whisper word-aligned chunks capped to max 3 words / <=16 chars
 *   - Bold crisp white sans-serif with tight #121114 outline + soft drop shadow
 *   - Warm golden #FFE27A emphasis on story `powerWords` + oversized 92px reveal on `heroWords`
 *   - Placed in the YouTube Shorts safe lower-middle zone (`bottom: 345px`)
 */
import React, { useMemo } from "react";

export interface TimedWord {
  w: string;
  s: number;
  e: number;
}

interface Chunk {
  words: TimedWord[];
  start: number;
  end: number;
}

function buildSubtitleChunks(words: TimedWord[], maxWords = 3, maxChars = 16): Chunk[] {
  const chunks: Chunk[] = [];
  let cur: TimedWord[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = cur[cur.length - 1];
    const gap = prev ? w.s - prev.e : 0;
    const prevEndsSentence = prev ? /[.,?!]$/.test(prev.w) : false;
    const curChars = cur.reduce((acc, x) => acc + x.w.length + 1, 0);

    if (cur.length > 0 && (gap > 0.28 || prevEndsSentence || cur.length >= maxWords || curChars + w.w.length > maxChars)) {
      chunks.push({ words: cur, start: cur[0].s, end: cur[cur.length - 1].e + 0.16 });
      cur = [];
    }
    cur.push(w);
  }
  if (cur.length > 0) {
    chunks.push({ words: cur, start: cur[0].s, end: cur[cur.length - 1].e + 0.24 });
  }
  return chunks;
}

export interface SubtitlesRickProps {
  frame: number;
  fps?: number;
  words: TimedWord[];
  powerWords?: ReadonlySet<string>;
  heroWords?: ReadonlySet<string>;
  bottomPx?: number;
}

export const SubtitlesRick: React.FC<SubtitlesRickProps> = ({
  frame,
  fps = 30,
  words,
  powerWords,
  heroWords,
  bottomPx = 345,
}) => {
  const chunks = useMemo(() => buildSubtitleChunks(words), [words]);
  const t = frame / fps;

  let active: Chunk | null = null;
  for (const ch of chunks) {
    if (t >= ch.start - 0.04 && t <= ch.end) {
      active = ch;
      break;
    }
  }
  if (!active) return null;

  const popU = Math.min(1, Math.max(0, (t - active.start) / 0.1));
  const scale = 0.9 + 0.1 * (1 - Math.pow(1 - popU, 3));
  const singleLower = active.words.length === 1 ? active.words[0].w.toLowerCase().replace(/[.,!?]+$/, "") : "";
  const isHeroReveal = Boolean(heroWords && singleLower && heroWords.has(singleLower));

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: bottomPx,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        pointerEvents: "none",
        padding: "0 56px",
        transform: `scale(${scale.toFixed(4)})`,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "nowrap",
          gap: 24,
          alignItems: "baseline",
          fontFamily: "'Segoe UI', 'Arial Black', Impact, sans-serif",
          fontWeight: 900,
          fontSize: isHeroReveal ? 92 : 64,
          lineHeight: 1.08,
          letterSpacing: "-0.015em",
          textAlign: "center",
          WebkitTextStroke: isHeroReveal ? "13px #121114" : "10px #121114",
          paintOrder: "stroke fill",
          textShadow: "0px 6px 14px rgba(0, 0, 0, 0.58)",
        }}
      >
        {active.words.map((w, idx) => {
          const isNow = t >= w.s - 0.03 && t <= w.e + 0.09;
          const lower = w.w.toLowerCase();
          const stripped = lower.replace(/[.,!?]+$/, "");
          const isPower = Boolean(powerWords && (powerWords.has(lower) || powerWords.has(stripped)));
          const col = isHeroReveal ? "#FFE27A" : isNow && isPower ? "#FFE27A" : "#FFFFFF";
          return (
            <span
              key={idx}
              style={{
                color: col,
                display: "inline-block",
                transform: isNow ? "scale(1.06)" : "scale(1.0)",
              }}
            >
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};
