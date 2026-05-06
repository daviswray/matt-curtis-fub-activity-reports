import crypto from "node:crypto";

/**
 * Follow Up Boss webhook verification (see FUB webhooks guide).
 * `FUB-Signature` header should equal hex HMAC-SHA256 of base64(rawBody) using `X-System-Key`.
 */
export function verifyFubWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  systemKey: string
): boolean {
  if (!signatureHeader || !systemKey) return false;
  const b64 = Buffer.from(rawBody, "utf8").toString("base64");
  const hmac = crypto.createHmac("sha256", systemKey).update(b64).digest("hex");
  try {
    const a = Buffer.from(hmac, "utf8");
    const b = Buffer.from(signatureHeader.trim(), "utf8");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
