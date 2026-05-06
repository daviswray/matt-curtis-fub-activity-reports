import "./config/env.js";
import cors from "cors";
import express, { type Request } from "express";
import fs from "node:fs";
import path from "node:path";
import { apiRouter } from "./routes/api.js";
import { webhooksRouter } from "./routes/webhooks.js";
import { getClientDistPath } from "./utils/paths.js";

const app = express();
const port = Number(process.env.PORT ?? 3001);

app.use(
  cors({
    origin: process.env.NODE_ENV === "production" ? false : true,
  })
);

app.use(
  express.json({
    limit: "2mb",
    verify: (req: Request, _res, buf) => {
      req.rawBody = buf.toString("utf8");
    },
  })
);

app.use("/api", apiRouter);
app.use("/webhooks", webhooksRouter);

const clientDist = getClientDistPath();
if (process.env.NODE_ENV === "production" && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.listen(port, () => {
  console.log(JSON.stringify({ ts: new Date().toISOString(), event: "server_listen", port }));
});
