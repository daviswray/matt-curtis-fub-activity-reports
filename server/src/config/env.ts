import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.join(process.cwd(), ".env") });
dotenv.config({ path: path.join(process.cwd(), "..", ".env") });

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env: ${name}`);
  return v;
}

export function getFubConfig(): {
  apiKey: string;
  systemName: string;
  systemKey: string;
  baseUrl: string;
} {
  return {
    apiKey: requireEnv("FUB_API_KEY"),
    systemName: requireEnv("FUB_SYSTEM_NAME"),
    systemKey: requireEnv("FUB_SYSTEM_KEY"),
    baseUrl: process.env.FUB_BASE_URL ?? "https://api.followupboss.com/v1",
  };
}

export function getAccountSlug(): string {
  return process.env.FUB_ACCOUNT_SLUG ?? "default";
}
