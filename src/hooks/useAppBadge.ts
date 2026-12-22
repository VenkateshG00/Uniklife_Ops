import { useEffect } from 'react'

export function useAppBadge(count: number) {
  useEffect(() => {
    try {
      if (count > 0) {
        navigator.setAppBadge?.(count)
      } else {
        navigator.clearAppBadge?.()
      }
    } catch {
      // Silently ignore — API not supported in this browser
    }
  }, [count])
}
