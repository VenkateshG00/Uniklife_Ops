import { describe, it, expect } from 'vitest'

// `?raw` rather than node:fs — this tsconfig targets the browser
// (`types: ["vite/client"]`), so pulling in @types/node just for a test
// would widen the app's type surface. Vite inlines these at build time.
import typesSrc from '../../lib/database.types.ts?raw'
import tasksServiceSrc from '../tasks.ts?raw'
import useTasksSrc from '../../hooks/useTasks.ts?raw'

/**
 * Guards the `last_updated_by` class of bug.
 *
 * `tasksService.update` spreads its payload straight into the PostgREST call,
 * so any key a caller invents is sent verbatim. `useUpdateTaskFromOrg` once
 * added `last_updated_by` — a column that does not exist — which made EVERY
 * task edit in the app fail at runtime: detail-panel chips, Kanban drag,
 * sub-task edits, project tasks. It typechecked cleanly, because the payload
 * was `Partial<EventTask>` and the hook cast around it.
 *
 * This asserts statically that every column name written by the task
 * mutation paths exists on `event_tasks` per the generated types, so the
 * check stays honest as the schema moves.
 */

const FILES: Record<string, string> = {
  'services/tasks.ts': tasksServiceSrc,
  'hooks/useTasks.ts': useTasksSrc,
}

/** Column names on a table, parsed from the generated `Row` block. */
function columnsOf(table: string): Set<string> {
  const start = typesSrc.indexOf(`      ${table}: {`)
  if (start === -1) throw new Error(`table ${table} not found in database.types.ts`)

  const rowStart = typesSrc.indexOf('Row: {', start)
  const rowEnd = typesSrc.indexOf('Insert: {', rowStart)
  const block = typesSrc.slice(rowStart, rowEnd)

  const cols = new Set<string>()
  for (const m of block.matchAll(/^\s{10}([a-z_][a-z0-9_]*)\??:/gm)) cols.add(m[1])
  if (cols.size === 0) throw new Error(`parsed no columns for ${table}`)
  return cols
}

/**
 * Object-literal keys passed to a named function call, e.g. the payload in
 * `tasksService.update(id, { title, last_updated_by: x })`.
 */
function literalKeysNear(source: string, marker: string): string[] {
  const keys: string[] = []
  let i = source.indexOf(marker)
  while (i !== -1) {
    // Take the balanced brace block that follows the marker.
    const open = source.indexOf('{', i)
    if (open === -1) break
    let depth = 0
    let end = open
    for (; end < source.length; end++) {
      if (source[end] === '{') depth++
      else if (source[end] === '}') { depth--; if (depth === 0) break }
    }
    const block = source.slice(open + 1, end)
    for (const m of block.matchAll(/(?:^|[,{\s])([a-z_][a-z0-9_]*)\s*:/g)) keys.push(m[1])
    i = source.indexOf(marker, end)
  }
  return keys
}

describe('task mutation payloads only use real columns', () => {
  const eventTaskCols = columnsOf('event_tasks')

  it('event_tasks does not have last_updated_by (the original bug)', () => {
    expect(eventTaskCols.has('last_updated_by')).toBe(false)
  })

  it('no task service or hook writes last_updated_by', () => {
    for (const f of Object.keys(FILES)) {
      const src = FILES[f]
      // Allow it inside a comment explaining the bug; forbid it in code.
      const code = src.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
      expect(code, `${f} writes a non-existent column`).not.toMatch(/last_updated_by/)
    }
  })

  it('every literal key sent to tasksService.update exists on event_tasks', () => {
    const src = FILES['hooks/useTasks.ts']
    const keys = literalKeysNear(src, 'tasksService.update(')
    const unknown = [...new Set(keys)].filter(k => !eventTaskCols.has(k))
    expect(unknown, `unknown columns in update payloads: ${unknown.join(', ')}`).toEqual([])
  })

  it('every literal key sent to tasksService.create exists on event_tasks', () => {
    const src = FILES['hooks/useTasks.ts']
    const keys = literalKeysNear(src, 'tasksService.create(')
    const unknown = [...new Set(keys)].filter(k => !eventTaskCols.has(k))
    expect(unknown, `unknown columns in create payloads: ${unknown.join(', ')}`).toEqual([])
  })
})
