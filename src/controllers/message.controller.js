import { Queue } from "../models/Queue.js";
import { Message } from "../models/Message.js";
import { newReceipt } from "../utils/receipt.js";
import { checkRate } from "../services/rateLimiter.js";

export async function enqueue(req, res) {
  const { queueId } = req.params;
  const { body, delaySec = 0, priority = 0 } = req.body;
  const q = await Queue.findOne({ _id: queueId, owner: req.user.id });
  if (!q) return res.status(404).json({ message: "Queue not found" });

  if (!checkRate(String(q._id), q.rateLimitPerMin)) {
    return res
      .status(429)
      .json({ message: "Rate limit exceeded for this queue" });
  }
  const availableAt = new Date(Date.now() + Math.max(0, delaySec) * 1000);
  const msg = await Message.create({
    queue: q._id,
    body,
    priority,
    availableAt,
  });
  return res.status(201).json({ id: msg._id });
}

export async function peek(req, res) {
  const { queueId } = req.params;
  const { limit = 10 } = req.query;
  const q = await Queue.findOne({ _id: queueId, owner: req.user.id });
  if (!q) return res.status(404).json({ message: "Queue not found" });
  const msgs = await Message.find({
    queue: q._id,
    inDLQ: false,
    lockedUntil: null,
    availableAt: { $lte: new Date() },
  })
    .sort(
      q.type === "PRIORITY" ? { priority: -1, createdAt: 1 } : { createdAt: 1 }
    )
    .limit(Number(limit));
  return res.json(msgs);
}

export async function receive(req, res) {
  const { queueId } = req.params;
  const { max = 1, visibilitySec } = req.query;
  const q = await Queue.findOne({ _id: queueId, owner: req.user.id });
  if (!q) return res.status(404).json({ message: "Queue not found" });
  const vt =
    Number(visibilitySec) > 0 ? Number(visibilitySec) : q.visibilityTimeoutSec;

  const now = new Date();
  const filter = {
    queue: q._id,
    inDLQ: false,
    lockedUntil: null,
    availableAt: { $lte: now },
  };
  const order =
    q.type === "PRIORITY" ? { priority: -1, createdAt: 1 } : { createdAt: 1 };

  const msgs = await Message.find(filter)
    .sort(order)
    .limit(Math.min(10, Number(max) || 1));
  const receipts = [];
  for (const m of msgs) {
    m.lockedUntil = new Date(Date.now() + vt * 1000);
    m.receipt = newReceipt();
    m.attempts += 1;
    await m.save();
    receipts.push({
      id: m._id,
      body: m.body,
      receipt: m.receipt,
      lockedUntil: m.lockedUntil,
      attempts: m.attempts,
    });
  }
  return res.json(receipts);
}

export async function ack(req, res) {
  const { queueId } = req.params;
  const { receipt } = req.body;
  const q = await Queue.findOne({ _id: queueId, owner: req.user.id });
  if (!q) return res.status(404).json({ message: "Queue not found" });
  const m = await Message.findOne({ queue: q._id, receipt });
  if (!m)
    return res
      .status(404)
      .json({ message: "Message not found or already acked" });
  await Message.deleteOne({ _id: m._id });
  return res.json({ ok: true });
}

export async function nack(req, res) {
  const { queueId } = req.params;
  const { receipt, reason = "" } = req.body;
  const q = await Queue.findOne({ _id: queueId, owner: req.user.id });
  if (!q) return res.status(404).json({ message: "Queue not found" });
  const m = await Message.findOne({ queue: q._id, receipt });
  if (!m)
    return res
      .status(404)
      .json({ message: "Message not found or already processed" });

  // If exceeded retries, move to DLQ
  if (m.attempts >= q.maxRetries) {
    if (q.deadLetterQueue) {
      m.queue = q.deadLetterQueue;
      m.inDLQ = true;
    }
    m.lockedUntil = null;
    m.receipt = null;
    await m.save();
    return res.json({ movedToDLQ: Boolean(q.deadLetterQueue) });
  }
  // Otherwise, make it immediately available again
  m.lockedUntil = null;
  m.receipt = null;
  await m.save();
  return res.json({ retriable: true });
}

export async function metrics(req, res) {
  const { queueId } = req.params;
  const q = await Queue.findOne({ _id: queueId, owner: req.user.id });
  if (!q) return res.status(404).json({ message: "Queue not found" });
  const now = new Date();
  const [ready, inFlight, delayed, dlq] = await Promise.all([
    Message.countDocuments({
      queue: q._id,
      inDLQ: false,
      lockedUntil: null,
      availableAt: { $lte: now },
    }),
    Message.countDocuments({
      queue: q._id,
      inDLQ: false,
      lockedUntil: { $gt: now },
    }),
    Message.countDocuments({
      queue: q._id,
      inDLQ: false,
      availableAt: { $gt: now },
    }),
    Message.countDocuments({ queue: q._id, inDLQ: true }),
  ]);
  return res.json({ ready, inFlight, delayed, dlq });
}
