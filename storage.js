const KEY = "soot_and_ribbon.hi";

export function readHighScore() {
  try {
    const raw = window.localStorage.getItem(KEY);
    const n = parseInt(raw ?? "0", 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function writeHighScore(score) {
  try {
    window.localStorage.setItem(KEY, String(Math.floor(score)));
  } catch {
    // Private browsing or blocked storage
  }
}
