export const CONTACT_RATE_LIMIT = 5;
export const CONTACT_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

type ContactRateLimitEntry = {
  accepted: number;
  resetAt: number;
};

type ContactRateLimitResult =
  | { allowed: true; remaining: number; resetAt: number }
  | { allowed: false; remaining: 0; resetAt: number; retryAfterSeconds: number };

const entries = new Map<string, ContactRateLimitEntry>();

export function getContactClientKey(request: Request): string {
  // Vercel supplies x-vercel-forwarded-for from the network edge. The
  // x-forwarded-for fallback supports local and non-Vercel reverse proxies,
  // which must overwrite rather than append to client-provided values.
  const forwardedFor = request.headers.get('x-vercel-forwarded-for')
    ?? request.headers.get('x-forwarded-for');
  const clientAddress = forwardedFor?.split(',')[0].trim();

  return clientAddress || 'unknown-client';
}

export function consumeContactSubmission(
  clientKey: string,
  now = Date.now(),
): ContactRateLimitResult {
  entries.forEach((entry, key) => {
    if (now >= entry.resetAt) entries.delete(key);
  });

  const current = entries.get(clientKey);

  if (!current || now >= current.resetAt) {
    const resetAt = now + CONTACT_RATE_LIMIT_WINDOW_MS;
    entries.set(clientKey, { accepted: 1, resetAt });
    return { allowed: true, remaining: CONTACT_RATE_LIMIT - 1, resetAt };
  }

  if (current.accepted >= CONTACT_RATE_LIMIT) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: current.resetAt,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.accepted += 1;
  return {
    allowed: true,
    remaining: CONTACT_RATE_LIMIT - current.accepted,
    resetAt: current.resetAt,
  };
}

export function resetContactRateLimitForTests() {
  if (process.env.NODE_ENV !== 'test') return;
  entries.clear();
}
