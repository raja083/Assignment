// Simple in-memory sliding window per-queue (ok for UG-level/testing)
const windows = new Map(); // key: queueId => { windowStart, count }
const WINDOW_MS = 60 * 1000;

export function checkRate(queueId, limitPerMin) {
  const now = Date.now();
  const entry = windows.get(queueId) || { windowStart: now, count: 0 };
  if (now - entry.windowStart >= WINDOW_MS) {
    entry.windowStart = now;
    entry.count = 0;
  }
  if (entry.count >= limitPerMin) return false;
  entry.count += 1;
  windows.set(queueId, entry);
  return true;
}
