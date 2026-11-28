export type RosterEntry = { id: string; full_name: string };

export function normalizeName(s: string) {
  return s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

function distance(a: string, b: string) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]!;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j]!;
      dp[j] = Math.min(dp[j]! + 1, dp[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length]!;
}

function similarity(a: string, b: string) {
  const max = Math.max(a.length, b.length);
  return max === 0 ? 0 : 1 - distance(a, b) / max;
}

/** Score how well a spoken/typed name fits a roster name (0–1). Best word-to-word match counts. */
export function nameScore(heard: string, rosterName: string) {
  const h = normalizeName(heard);
  const r = normalizeName(rosterName);
  if (!h || !r) return 0;
  if (h === r) return 1;
  const whole = similarity(h, r);
  const hw = h.split(" ");
  const rw = r.split(" ");
  let best = 0;
  for (const x of hw) for (const y of rw) if (x.length >= 2 && y.length >= 2) best = Math.max(best, similarity(x, y));
  return Math.max(whole, best * 0.9);
}

/** Roster entries that plausibly match, best first. Several results mean the worker must choose. */
export function matchRoster(heard: string, roster: RosterEntry[], threshold = 0.7) {
  return roster
    .map((e) => ({ entry: e, score: nameScore(heard, e.full_name) }))
    .filter((m) => m.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .map((m) => m.entry);
}
