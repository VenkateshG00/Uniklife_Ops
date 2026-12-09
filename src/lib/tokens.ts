/**
 * Design tokens for contexts that cannot use Tailwind classes — Recharts
 * props, inline SVG `stroke`/`fill`, and canvas.
 *
 * These MUST stay in step with `tailwind.config.js`. A hex literal written
 * straight into a component is how the palette drifts: before this module
 * existed, eight components still painted `#6366f1`, the indigo from an
 * earlier brand ramp, while everything around them had moved to blue.
 *
 * Rule: never write a raw hex in a component. Import from here, and if a
 * colour is missing add it here first.
 */

/** Primary ramp — mirrors `theme.extend.colors.brand`. */
export const brand = {
  50:  '#eff6ff',
  100: '#dbeafe',
  200: '#bfdbfe',
  300: '#93c5fd',
  400: '#60a5fa',
  500: '#3b82f6',
  600: '#2563eb',
  700: '#1d4ed8',
  800: '#1e40af',
  900: '#1e3a8a',
  950: '#172554',
} as const

/** Neutral ramp — Tailwind `slate`, the only greyscale this product uses. */
export const neutral = {
  50:  '#f8fafc',
  100: '#f1f5f9',
  200: '#e2e8f0',
  300: '#cbd5e1',
  400: '#94a3b8',
  500: '#64748b',
  600: '#475569',
  700: '#334155',
  800: '#1e293b',
  900: '#0f172a',
} as const

/** Semantic status colours. Mirrors the `status` palette in Tailwind. */
export const status = {
  success: '#10b981',
  warning: '#f59e0b',
  danger:  '#ef4444',
  dangerStrong: '#dc2626',
  info:    brand[500],
  neutral: neutral[400],
} as const

/**
 * Task priority. A four-step severity scale, distinct from `status`: these
 * must stay visually ordered red → orange → amber → grey, so `high` needs an
 * orange that `status` does not carry.
 */
export const priority = {
  critical: '#ef4444',
  high:     '#f97316',
  medium:   '#f59e0b',
  low:      neutral[400],
} as const

/**
 * Categorical series palette for charts.
 *
 * Ordered for maximum adjacent contrast, so neighbouring slices stay
 * distinguishable. Starts on brand so a single-series chart matches the UI.
 * Six is deliberate — beyond that, hue alone stops being readable and the
 * chart needs direct labels or grouping instead of more colours.
 */
export const chartSeries = [
  brand[600],   // blue
  '#10b981',    // emerald
  '#f59e0b',    // amber
  '#8b5cf6',    // violet
  '#ec4899',    // pink
  '#14b8a6',    // teal
] as const

/**
 * Fixed meanings in delivery/completion charts. These are semantic, not
 * categorical — do not reorder or reuse them for other series.
 */
export const deliveryBuckets = {
  completedOnTime: '#10b981',
  completedLate:   '#f59e0b',
  overdue:         '#ef4444',
  openNotYetDue:   brand[500],
} as const

/** Readiness gauge thresholds, matching `readinessPctColor` in utils. */
export const readiness = {
  good:    '#10b981',   // >= 90
  warning: '#f59e0b',   // >= 70
  poor:    '#ef4444',   // < 70
  track:   neutral[200],
} as const

/** Chart chrome, theme-aware. Pass `darkMode` from `useUiStore`. */
export const chartAxis = (darkMode: boolean) => ({
  tick: darkMode ? neutral[400] : neutral[500],
  grid: darkMode ? neutral[700] : neutral[200],
})

export const chartTooltip = (darkMode: boolean) => ({
  borderRadius: 12,
  fontSize: 12,
  backgroundColor: darkMode ? neutral[800] : '#ffffff',
  border: `1px solid ${darkMode ? neutral[700] : neutral[200]}`,
  color: darkMode ? neutral[200] : neutral[900],
})

/** Tooltip hover band behind the cursor. */
export const chartCursor = (darkMode: boolean) =>
  darkMode ? 'rgba(148,163,184,.1)' : 'rgba(100,116,139,.08)'

/**
 * The palette offered to users when they colour a category, tag, project or
 * workflow step. This is *user data*, not UI theming — it stays a fixed,
 * recognisable set even if the brand ramp changes, so saved colours keep
 * meaning. Shared so the pickers cannot drift apart.
 */
export const swatches = [
  '#ef4444',
  '#f59e0b',
  '#10b981',
  '#6366f1',
  '#0ea5e9',
  '#a855f7',
  '#f97316',
  '#334155',
] as const

/** Default colours cycled through when creating workflow steps. */
export const stepColors = [
  neutral[500],
  brand[500],
  '#f59e0b',
  '#10b981',
  '#a855f7',
  '#ef4444',
] as const

/**
 * Third-party brand colours. Fixed by those companies — never retheme them,
 * and never reuse them as UI colours.
 */
export const external = {
  whatsapp: '#25d366',
  facebook: '#1877f2',
  google:   '#ea4335',
  youtube:  '#ff0000',
} as const
