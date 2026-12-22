import toast from 'react-hot-toast'

interface ErrorContext {
  module?: string
  action?: string
  userId?: string
  extra?: Record<string, unknown>
}

const errors: { timestamp: string; message: string; stack?: string; context?: ErrorContext }[] = []
const MAX_ERRORS = 100

export function trackError(error: unknown, context?: ErrorContext) {
  const err = error instanceof Error ? error : new Error(String(error))
  const entry = {
    timestamp: new Date().toISOString(),
    message: err.message,
    stack: err.stack,
    context,
  }

  errors.push(entry)
  if (errors.length > MAX_ERRORS) errors.shift()

  if (import.meta.env.DEV) {
    console.error('[ErrorTracking]', err.message, context)
  }
}

export function getRecentErrors() {
  return [...errors]
}

export function clearErrors() {
  errors.length = 0
}

export function setupGlobalErrorHandlers() {
  window.addEventListener('error', (e) => {
    trackError(e.error ?? e.message, { module: 'global', action: 'uncaught' })
  })

  window.addEventListener('unhandledrejection', (e) => {
    trackError(e.reason, { module: 'global', action: 'unhandled-promise' })
  })
}

export function withErrorTracking<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  context: ErrorContext,
): T {
  return (async (...args: any[]) => {
    try {
      return await fn(...args)
    } catch (err) {
      trackError(err, context)
      toast.error((err as Error).message || 'Something went wrong')
      throw err
    }
  }) as T
}
