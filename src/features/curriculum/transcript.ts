import type { SentenceCue } from '@/schemas/learning';

export type Transcript = {
  text: { de: string; en: string; ar: string };
  cues?: SentenceCue[];
  timingsVerified?: boolean;
};

export function verifiedSentences({ cues, timingsVerified }: Transcript) {
  if (!cues?.length || timingsVerified === false) return;
  if (cues.every((c,i) => (c.verified ?? timingsVerified) === true &&
    c.start >= (cues[i-1]?.end ?? 0) && c.end > c.start)) return cues;
}

// Half-open media intervals. Silence between sentences has no active line.
export function activeSentence(cues: readonly Pick<SentenceCue,'start'|'end'>[], seconds: number) {
  let low = 0, high = cues.length - 1;
  while (low <= high) {
    const mid = (low + high) >>> 1;
    const cue = cues[mid]!;
    if (seconds < cue.start) high = mid - 1;
    else if (seconds >= cue.end) low = mid + 1;
    else return Number.isFinite(seconds) ? mid : -1;
  }
  return -1;
}
