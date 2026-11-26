import "server-only";

import { after } from "next/server";

import { processEmailQueue } from "./queue";

/**
 * Sends queued emails right after the current response finishes (Next.js `after`).
 * Outside a request (scripts, tests) it runs immediately in the background.
 * The cron route retries anything that fails here.
 */
export function scheduleEmailQueueRun(): void {
  const run = () =>
    processEmailQueue().catch((err: unknown) => console.error("[email] queue run failed", err));
  try {
    after(run);
  } catch {
    void run();
  }
}
