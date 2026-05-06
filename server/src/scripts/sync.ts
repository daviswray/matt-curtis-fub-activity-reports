import "../config/env.js";
import { getAccountSlug, getFubConfig } from "../config/env.js";
import { ensureDefaultAccount } from "../services/accountService.js";
import { FubClient } from "../services/fubClient.js";
import {
  SYNC_ORDER,
  type SyncResourceName,
  syncResource,
} from "../services/sync/syncEngine.js";

function usage(): void {
  console.error(`Usage: npm run sync -- [${SYNC_ORDER.join("|")}|all]`);
  process.exit(1);
}

async function main(): Promise<void> {
  const arg = (process.argv[2] ?? "all").trim();
  getFubConfig();

  const slug = getAccountSlug();
  const account = await ensureDefaultAccount(slug);
  const client = new FubClient();

  if (arg === "all") {
    for (const r of SYNC_ORDER) {
      console.error(`Syncing ${r}…`);
      const n = await syncResource(client, account.id, r);
      console.error(`Done ${r}: ${n} rows`);
    }
    return;
  }

  if (!SYNC_ORDER.includes(arg as SyncResourceName)) usage();

  const n = await syncResource(client, account.id, arg as SyncResourceName);
  console.error(`Done ${arg}: ${n} rows`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
