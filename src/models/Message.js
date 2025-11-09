import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    queue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Queue",
      required: true,
    },
    body: { type: Object, required: true },
    priority: { type: Number, default: 0 },
    availableAt: { type: Date, default: () => new Date() }, // for delays
    lockedUntil: { type: Date, default: null }, // visibility timeout
    receipt: { type: String, default: null },
    attempts: { type: Number, default: 0 },
    inDLQ: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Helpful indexes for queries
messageSchema.index({ queue: 1, availableAt: 1, lockedUntil: 1, priority: -1 });
messageSchema.index({ queue: 1, inDLQ: 1 });

export const Message = mongoose.model("Message", messageSchema);
