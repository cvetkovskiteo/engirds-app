/**
 * Small in-memory limiter for login and sign-up attempts. Resets when the server
 * restarts, which is fine for a single local process.
 */
type Bucket = { count: number; resetAt: number };

export function createLimiter(max: number, windowMs: number) {
  const buckets = new Map<string, Bucket>();
  return {
    /** Returns true if the attempt is allowed and records it. */
    hit(key: string, now = Date.now()): boolean {
      const b = buckets.get(key);
      if (!b || b.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return true;
      }
      b.count += 1;
      return b.count <= max;
    },
    reset(key: string) {
      buckets.delete(key);
    },
  };
}

export const loginLimiter = createLimiter(8, 10 * 60 * 1000);
export const signupLimiter = createLimiter(5, 10 * 60 * 1000);
