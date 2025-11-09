import { Message } from "../models/Message.js";

// Runs periodically to:
// 1) Unlock expired visibility timeouts (lockedUntil < now)
// 2) Activate delayed messages (availableAt <= now)
export function startScheduler() {
  const TICK_MS = 2000;
  async function tick() {
    const now = new Date();
    try {
      // Unlock timed-out in-flight messages (set lockedUntil=null, receipt=null)
      await Message.updateMany(
        { lockedUntil: { $ne: null, $lte: now }, inDLQ: false },
        { $set: { lockedUntil: null, receipt: null } }
      );
      // No special op for delays; consumers filter by availableAt <= now
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error("[scheduler] error", e.message);
    }
  }
  tick();
  return setInterval(tick, TICK_MS);
}
