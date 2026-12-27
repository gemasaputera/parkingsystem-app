/**
 * Indonesian plate normalization, validation, and OCR candidate ranking.
 *
 * This module is deliberately free of React Native imports so it can be
 * exercised with Node's built-in test runner.
 */

export type PlateSource = 'ocr' | 'edited' | 'manual';

export type OcrFrame = { top: number; left: number; width: number; height: number };

export type OcrLine = { text: string; frame?: OcrFrame };

export type OcrResult = {
  text: string;
  blocks: { text?: string; lines: OcrLine[] }[];
};

const PLATE_RE = /^([A-Z]{1,2})([0-9]{1,4})([A-Z]{0,3})$/;
const DIGIT_LOOKALIKES = /[0-9OI]/;

/** Uppercase the typed value, turn separators into spaces, and collapse runs. */
export function normalizeDisplay(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** Uppercase and separate while typing without trimming the trailing space. */
export function normalizeInput(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .replace(/ {2,}/g, ' ');
}

/** Comparison key: uppercase alphanumerics only. */
export function normalizeKey(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Whether the key has the Indonesian shape: 1–2 letters, 1–4 digits, 0–3 letters. */
export function isPlateShaped(raw: string): boolean {
  return PLATE_RE.test(normalizeKey(raw));
}

/** Format a valid key as "AB 1234 CD"; otherwise return the cleaned display value. */
export function formatPlate(raw: string): string {
  const match = PLATE_RE.exec(normalizeKey(raw));
  if (!match) return normalizeDisplay(raw);
  const [, prefix, digits, suffix] = match;
  return `${prefix} ${digits}${suffix ? ` ${suffix}` : ''}`;
}

/**
 * Correct OCR look-alikes inside the digit group only: O → 0 and I → 1.
 * The letter prefix and suffix are left alone.
 */
export function correctLookAlikes(raw: string): string {
  const key = normalizeKey(raw);
  if (isPlateShaped(key)) return formatPlate(key);

  const prefixMatch = /^([A-Z]{1,2})(.+)$/.exec(key);
  if (!prefixMatch) return normalizeDisplay(raw);

  const [, prefix, rest] = prefixMatch;
  let index = 0;
  let digits = '';
  while (index < rest.length && digits.length < 4 && DIGIT_LOOKALIKES.test(rest[index])) {
    const character = rest[index];
    digits += character === 'O' ? '0' : character === 'I' ? '1' : character;
    index += 1;
  }
  const suffix = rest.slice(index).replace(/[^A-Z]/g, '');
  const candidate = `${prefix}${digits}${suffix}`;
  return isPlateShaped(candidate) ? formatPlate(candidate) : normalizeDisplay(raw);
}

function centerDistance(
  frame: OcrFrame | undefined,
  image: { width: number; height: number } | undefined,
): number {
  if (!frame || !image || image.width <= 0 || image.height <= 0) return 0.5;
  const dx = frame.left + frame.width / 2 - image.width / 2;
  const dy = frame.top + frame.height / 2 - image.height / 2;
  const diagonal = Math.hypot(image.width, image.height) / 2;
  if (diagonal <= 0) return 0.5;
  return Math.min(1, Math.hypot(dx, dy) / diagonal);
}

/**
 * Pick the most plate-like line from an ML Kit result.
 * Scores shaped candidates higher when they are closer to the crop center;
 * returns null when no line looks like a plate (the caller falls back to manual entry).
 */
export function pickCandidate(
  result: OcrResult,
  image?: { width: number; height: number },
): string | null {
  const lines: OcrLine[] = [];
  for (const block of result.blocks ?? []) {
    for (const line of block.lines ?? []) {
      if (line.text?.trim()) lines.push(line);
    }
  }
  if (lines.length === 0 && result.text) {
    for (const text of result.text.split(/\n+/)) {
      if (text.trim()) lines.push({ text });
    }
  }

  const seen = new Set<string>();
  let best: { plate: string; score: number } | null = null;

  for (const line of lines) {
    const plate = correctLookAlikes(line.text);
    const key = normalizeKey(plate);
    if (!isPlateShaped(key) || seen.has(key)) continue;
    seen.add(key);
    const score = 100 + key.length - centerDistance(line.frame, image) * 30;
    if (!best || score > best.score) best = { plate, score };
  }

  return best?.plate ?? null;
}
