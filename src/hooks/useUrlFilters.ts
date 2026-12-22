import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

export function useUrlFilters<T extends Record<string, string>>(defaults: T) {
  const [params, setParams] = useSearchParams()

  const values = {} as T
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    values[key] = (params.get(key as string) ?? defaults[key]) as T[keyof T]
  }

  const set = useCallback(
    (key: keyof T, value: string) => {
      setParams(prev => {
        const next = new URLSearchParams(prev)
        if (value === defaults[key]) {
          next.delete(key as string)
        } else {
          next.set(key as string, value)
        }
        return next
      }, { replace: true })
    },
    [setParams, defaults],
  )

  return { values, set }
}
