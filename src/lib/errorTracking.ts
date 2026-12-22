import toast from 'react-hot-toast'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ErrorSeverity = 'info' | 'warning' | 'error' | 'critical'

export interface ErrorContext {
  module?: string
  action?: string
  userId?: string
  extra?: Record<string, string | unknown>
}

export interface ErrorEntry {
  id: string
  timestamp: string
  message: string
  stack?: string
  severity: ErrorSeverity
  context?: ErrorContext
  sessionId: string
}

// ---------------------------------------------------------------------------
// Session ID — one random UUID per page load
// ---------------------------------------------------------------------------

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  // Fallback for older browsers
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

const SESSION_ID = generateSessionId()

export function getSessionId(): string {
  return SESSION_ID
}

// ---------------------------------------------------------------------------
// Error store + deduplication
// ---------------------------------------------------------------------------

const errors: ErrorEntry[] = []
const MAX_ERRORS = 200
const MAX_DUPES_PER_SESSION = 3

/** Tracks how many times we've seen each error message this session */
const dupeCounts = new Map<string, number>()

function isDuplicate(message: string): boolean {
  const count = dupeCounts.get(message) ?? 0
  if (count >= MAX_DUPES_PER_SESSION) return true
  dupeCounts.set(message, count + 1)
  return false
}

// ---------------------------------------------------------------------------
// Core tracking
// ---------------------------------------------------------------------------

/**
 * Track an error with optional context. The original API — severity defaults
 * to 'error'.
 */
export function trackError(error: unknown, context?: ErrorContext): void {
  reportError(
    error instanceof Error ? error : new Error(String(error)),
    { severity: 'error', context },
  )
}

export interface ReportErrorOptions {
  severity?: ErrorSeverity
  context?: ErrorContext | Record<string, string>
}

/**
 * Structured error reporting with severity, context, and deduplication.
 */
export function reportError(error: Error, options: ReportErrorOptions = {}): void {
  const { severity = 'error', context } = options

  // Deduplication
  if (isDuplicate(error.message)) return

  const entry: ErrorEntry = {
    id: generateSessionId(), // unique per entry
    timestamp: new Date().toISOString(),
    message: error.message,
    stack: error.stack,
    severity,
    context: context as ErrorContext | undefined,
    sessionId: SESSION_ID,
  }

  errors.push(entry)
  if (errors.length > MAX_ERRORS) errors.shift()

  if (import.meta.env.DEV) {
    const label = severity === 'critical' ? '🔴 CRITICAL' : severity === 'warning' ? '⚠️  WARNING' : severity === 'info' ? 'ℹ️  INFO' : '❌ ERROR'
    console.error(`[ErrorTracking] ${label}`, error.message, context)
  }
}

// ---------------------------------------------------------------------------
// Accessors
// ---------------------------------------------------------------------------

/** Get all logged errors (most recent last). */
export function getErrorLog(): ErrorEntry[] {
  return [...errors]
}

/** Legacy alias */
export function getRecentErrors(): ErrorEntry[] {
  return getErrorLog()
}

export function clearErrors(): void {
  errors.length = 0
  dupeCounts.clear()
}

// ---------------------------------------------------------------------------
// Global handlers
// ---------------------------------------------------------------------------

export function setupGlobalErrorHandlers(): void {
  window.addEventListener('error', (e) => {
    reportError(
      (e.error as Error) ?? new Error(String(e.message)),
      { severity: 'error', context: { module: 'global', action: 'uncaught' } },
    )
  })

  window.addEventListener('unhandledrejection', (e) => {
    const err = e.reason instanceof Error ? e.reason : new Error(String(e.reason))
    reportError(err, {
      severity: 'error',
      context: { module: 'global', action: 'unhandled-promise' },
    })
  })
}

// ---------------------------------------------------------------------------
// Higher-order helper
// ---------------------------------------------------------------------------

export function withErrorTracking<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  context: ErrorContext,
): T {
  return (async (...args: any[]) => {
    try {
      return await fn(...args)
    } catch (err) {
      reportError(
        err instanceof Error ? err : new Error(String(err)),
        { severity: 'error', context },
      )
      toast.error((err as Error).message || 'Something went wrong')
      throw err
    }
  }) as T
}
