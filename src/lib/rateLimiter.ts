interface RateLimitEntry {
  count: number
  resetAt: number
}

const limits = new Map<string, RateLimitEntry>()

export interface RateLimitOptions {
  maxRequests: number
  windowMs: number
}

const DEFAULTS: RateLimitOptions = {
  maxRequests: 60,
  windowMs: 60_000,
}

export function checkRateLimit(
  key: string,
  options: Partial<RateLimitOptions> = {},
): { allowed: boolean; remaining: number; resetIn: number } {
  const { maxRequests, windowMs } = { ...DEFAULTS, ...options }
  const now = Date.now()

  let entry = limits.get(key)
  if (!entry || now >= entry.resetAt) {
    entry = { count: 0, resetAt: now + windowMs }
    limits.set(key, entry)
  }

  entry.count++

  if (entry.count > maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetIn: entry.resetAt - now,
    }
  }

  return {
    allowed: true,
    remaining: maxRequests - entry.count,
    resetIn: entry.resetAt - now,
  }
}

export function createRateLimitedFn<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  key: string,
  options?: Partial<RateLimitOptions>,
): T {
  return (async (...args: any[]) => {
    const result = checkRateLimit(key, options)
    if (!result.allowed) {
      throw new Error(`Rate limited. Try again in ${Math.ceil(result.resetIn / 1000)}s`)
    }
    return fn(...args)
  }) as T
}
