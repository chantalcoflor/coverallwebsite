/** Retry schedule for the email/CRM outboxes (pure; unit-tested). */
export const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 30 * 60_000] as const;

/**
 * After `attempts` failed tries (1-based), when to try again — or null when attempts are used
 * up and the row should be marked FAILED.
 */
export function nextAttemptAfterFailure(
  attempts: number,
  maxAttempts: number,
  now: Date = new Date(),
): Date | null {
  if (attempts >= maxAttempts) return null;
  const delay =
    RETRY_DELAYS_MS[Math.min(attempts - 1, RETRY_DELAYS_MS.length - 1)] ?? RETRY_DELAYS_MS[0];
  return new Date(now.getTime() + delay);
}
