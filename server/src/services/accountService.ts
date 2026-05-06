import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { fubAccounts } from "../db/schema.js";

export async function ensureDefaultAccount(slug: string): Promise<{ id: string; slug: string }> {
  const existing = await db
    .select({ id: fubAccounts.id, slug: fubAccounts.slug })
    .from(fubAccounts)
    .where(eq(fubAccounts.slug, slug))
    .limit(1);

  if (existing[0]) return existing[0];

  const [row] = await db
    .insert(fubAccounts)
    .values({ slug, name: slug })
    .returning({ id: fubAccounts.id, slug: fubAccounts.slug });

  return row!;
}

export async function getAccountBySlug(slug: string) {
  const rows = await db.select().from(fubAccounts).where(eq(fubAccounts.slug, slug)).limit(1);
  return rows[0] ?? null;
}
