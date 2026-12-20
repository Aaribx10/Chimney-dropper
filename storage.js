const STORAGE_KEY = "chimney_dropper_best_v1";

export function loadBestScore() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = Number.parseInt(saved || "0", 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(value) {
  try {
    localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // Ignore storage restrictions in sandboxed environments
  }
}
