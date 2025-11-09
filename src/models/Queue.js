import mongoose from "mongoose";

const queueSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: { type: String, required: true },
    type: { type: String, enum: ["FIFO", "PRIORITY"], default: "FIFO" },
    visibilityTimeoutSec: { type: Number, default: 30 },
    maxRetries: { type: Number, default: 3 },
    rateLimitPerMin: { type: Number, default: 120 },
    deadLetterQueue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Queue",
      default: null,
    },
  },
  { timestamps: true }
);

queueSchema.index({ owner: 1, name: 1 }, { unique: true });

export const Queue = mongoose.model("Queue", queueSchema);
