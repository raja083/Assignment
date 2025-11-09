import { Router } from "express";
import { auth } from "../middleware/auth.js";
import {
  enqueue,
  receive,
  ack,
  nack,
  peek,
  metrics,
} from "../controllers/message.controller.js";

const r = Router({ mergeParams: true });

// All routes below require auth
r.post("/:queueId/enqueue", auth, enqueue);
r.get("/:queueId/peek", auth, peek);
r.get("/:queueId/receive", auth, receive); // query: max, visibilitySec
r.post("/:queueId/ack", auth, ack);
r.post("/:queueId/nack", auth, nack);
r.get("/:queueId/metrics", auth, metrics);

export default r;
