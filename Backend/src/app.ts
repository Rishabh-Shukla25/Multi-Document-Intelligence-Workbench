import express from "express";
import type { Request, Response, NextFunction } from "express";
import multer from "multer";
import cors from "cors";
import { router } from "./routes/document.routes.js";
import { config } from "./config/config.js";

const app = express();

app.use(cors({ origin: config.CORS_ORIGIN }));
app.use(express.json({ limit: "100kb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api", router);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    res.status(400).json({ error: err.message });
    return;
  }
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }

  const status = (err as { status?: number })?.status;
  const message = err instanceof Error ? err.message : "";

  if (status === 429) {
    res.status(503).json({
      error: "AI provider rate limit or quota reached. Try again shortly.",
    });
    return;
  }
  if (status === 401 || status === 403 || /API key/i.test(message)) {
    res.status(503).json({ error: "AI provider rejected the API key." });
    return;
  }

  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

export default app;
