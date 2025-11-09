import { Queue } from "../models/Queue.js";

export async function createQueue(req, res) {
  const {
    name,
    type = "FIFO",
    visibilityTimeoutSec = 30,
    maxRetries = 3,
    rateLimitPerMin = 120,
    deadLetterQueue = null,
  } = req.body;
  if (!name) return res.status(400).json({ message: "name required" });
  const q = await Queue.create({
    owner: req.user.id,
    name,
    type,
    visibilityTimeoutSec,
    maxRetries,
    rateLimitPerMin,
    deadLetterQueue,
  });
  return res.status(201).json(q);
}

export async function listQueues(req, res) {
  const qs = await Queue.find({ owner: req.user.id }).sort({ createdAt: -1 });
  return res.json(qs);
}

export async function deleteQueue(req, res) {
  const { id } = req.params;
  await Queue.deleteOne({ _id: id, owner: req.user.id });
  return res.json({ ok: true });
}
