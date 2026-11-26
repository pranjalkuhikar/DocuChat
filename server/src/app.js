import express from "express";
import cors from "cors";
import { requestTimeout } from "./middleware/error-handler.js";
import indexRouter from "./routes/doc.route.js";

const app = express();

// CORS: restrict to the deployed frontend when ALLOWED_ORIGINS is set
// (comma-separated). Unset = allow any origin, which is the local-dev behaviour.
const allowed = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
app.use(cors(allowed.length ? { origin: allowed } : {}));

app.use(express.json());
app.use(requestTimeout(120000));

// /api/clear wipes the shared Pinecone index. On a public demo that is a
// one-request denial of service, so gate it behind a token when one is set.
// Unset = local dev, unchanged.
app.use("/api/clear", (req, res, next) => {
  const token = process.env.DEMO_ADMIN_TOKEN;
  if (!token) return next();
  if (req.get("x-demo-token") === token) return next();
  return res.status(401).json({ message: "x-demo-token required" });
});

app.use("/api", indexRouter);

export default app;
