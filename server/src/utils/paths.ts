import path from "node:path";
import { fileURLToPath } from "node:url";

/** Repo root when cwd is `server/` (local dev + Heroku npm workspace). */
export function getRepoRoot(): string {
  return path.resolve(process.cwd(), "..");
}

export function getClientDistPath(): string {
  return path.join(getRepoRoot(), "client", "dist");
}

/** Stable dirname for modules compiled to `dist/`. */
export function distDir(importMetaUrl: string): string {
  return path.dirname(fileURLToPath(importMetaUrl));
}
