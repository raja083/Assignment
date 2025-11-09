import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.routes.js";
import queueRoutes from "./routes/queue.routes.js";
import messageRoutes from "./routes/message.routes.js";
import { startScheduler } from "./services/scheduler.js";

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/queues", queueRoutes);
app.use("/api/messages", messageRoutes);

const PORT = process.env.PORT || 4000;

async function main() {
  await connectDB();
  startScheduler();
  app.listen(PORT, () => console.log(`[HTTP] listening on :${PORT}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
