/**
 * Non-component helpers for the project settings panels. Kept out of
 * `shared.tsx` so that file only exports components and fast refresh works.
 */

/**
 * Displayed Monday-first, stored 0 = Sunday .. 6 = Saturday to match
 * `project_channel_reports.days`.
 */
export const WEEK_DAYS: { value: number; label: string }[] = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 0, label: 'Sun' },
]

export function dayLabels(days: number[]): string {
  return WEEK_DAYS.filter(d => days.includes(d.value)).map(d => d.label).join(', ')
}

const TZ_FALLBACK = [
  'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Europe/London',
  'Europe/Berlin', 'America/New_York', 'America/Los_Angeles', 'UTC',
]

/**
 * `Intl.supportedValuesOf` is not in every runtime's lib typings, so it is
 * probed defensively and falls back to a short list.
 */
export function timezoneOptions(): string[] {
  try {
    const fn = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf
    const all = fn?.('timeZone')
    if (all?.length) return all
  } catch {
    /* fall through to the short list */
  }
  return TZ_FALLBACK
}

/** `14:30` → `2:30 PM` for the human summary lines. */
export function formatTime(value: string): string {
  const [h, m] = value.split(':')
  const hour = Number(h)
  if (Number.isNaN(hour)) return value
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const display = hour % 12 === 0 ? 12 : hour % 12
  return `${display}:${m ?? '00'} ${suffix}`
}

/** Initials for an avatar tile, e.g. `Venkatesh G` → `VG`. */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
