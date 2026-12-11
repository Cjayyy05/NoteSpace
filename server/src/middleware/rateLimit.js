const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 120;
const DEFAULT_MAX_STORE_SIZE = 10_000;

export function createRateLimiter({
  windowMs = DEFAULT_WINDOW_MS,
  max = DEFAULT_MAX_REQUESTS,
  code = 'RATE_LIMIT_EXCEEDED',
  message = 'Too many requests. Please wait a moment before trying again.',
  skip = null,
  keyGenerator = null,
  maxStoreSize = DEFAULT_MAX_STORE_SIZE,
} = {}) {
  const hits = new Map();

  function pruneExpired(now) {
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }

  const cleanupIntervalMs = Math.max(windowMs, 30_000);
  const cleanupTimer = setInterval(() => {
    pruneExpired(Date.now());
  }, cleanupIntervalMs);
  cleanupTimer.unref?.();

  function middleware(req, res, next) {
    if (max <= 0 || (typeof skip === 'function' && skip(req))) {
      return next();
    }

    const now = Date.now();
    const key =
      typeof keyGenerator === 'function'
        ? keyGenerator(req)
        : req.ip || req.socket?.remoteAddress || 'unknown';

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      if (hits.size >= maxStoreSize) {
        pruneExpired(now);
        if (hits.size >= maxStoreSize) {
          const oldestKey = hits.keys().next().value;
          if (oldestKey !== undefined) {
            hits.delete(oldestKey);
          }
        }
      }

      entry = {
        count: 0,
        resetAt: now + windowMs,
      };
      hits.set(key, entry);
    }

    entry.count += 1;

    const remaining = Math.max(0, max - entry.count);
    const resetEpochSeconds = Math.ceil(entry.resetAt / 1000);

    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(resetEpochSeconds));

    if (entry.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        error: {
          code,
          message,
        },
      });
    }

    return next();
  }

  middleware.destroy = () => {
    clearInterval(cleanupTimer);
    hits.clear();
  };

  return middleware;
}
