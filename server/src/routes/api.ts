import { Router } from "express";
import { getFubConfig } from "../config/env.js";
import { FubClient } from "../services/fubClient.js";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({ ok: true, service: "call-reporting-api" });
});

/** Smoke-test FUB credentials (does not persist). */
apiRouter.get("/fub/ping", async (_req, res) => {
  try {
    getFubConfig();
    const client = new FubClient();
    await client.get("/users?limit=1", { operation: "GET /users ping" });
    res.json({ ok: true, fub: "reachable" });
  } catch (e) {
    const missing =
      e instanceof Error && e.message.startsWith("Missing required env")
        ? "configure FUB_API_KEY, FUB_SYSTEM_NAME, FUB_SYSTEM_KEY"
        : String(e);
    res.status(e && typeof e === "object" && "status" in e && (e as { status?: number }).status === 403 ? 403 : 502).json({
      ok: false,
      error: missing,
    });
  }
});
