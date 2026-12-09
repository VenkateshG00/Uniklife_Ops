import { describe, it, expect } from 'vitest'

// `?raw` + import.meta.glob rather than node:fs — this tsconfig targets the
// browser (`types: ["vite/client"]`), so adding @types/node for a test would
// widen the app's type surface. Vite inlines all of this at build time.
import typesSrc from '../../lib/database.types.ts?raw'

const serviceFiles = import.meta.glob('../*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/**
 * Guards the `PGRST200` class of bug.
 *
 * PostgREST resolves an embed like `requester:profiles!requested_by(...)` by
 * looking for a foreign key named in the hint. `budget_approvals` embedded
 * `profiles!requested_by` when `requested_by` pointed at `auth.users`, not
 * `public.profiles` — so the query failed at runtime with PGRST200 while
 * typechecking perfectly. Migration 030 repointed those FKs.
 *
 * Every embed hint names a column on the SOURCE table. This asserts, without
 * a network call, that the column exists — the cheapest half of the check.
 * A wrong hint column is the most common way to reintroduce the bug.
 *
 * Not covered: whether the FK actually targets the embedded table. That needs
 * live introspection; the probes in CHANGELOG cover it manually.
 */


/** Every table name in the generated `Tables` block. */
function allTables(): string[] {
  const out: string[] = []
  for (const m of typesSrc.matchAll(/^ {6}([a-z_][a-z0-9_]*): \{$/gm)) out.push(m[1])
  return [...new Set(out)]
}

function columnsOf(table: string): Set<string> | null {
  const start = typesSrc.indexOf(`      ${table}: {`)
  if (start === -1) return null
  const rowStart = typesSrc.indexOf('Row: {', start)
  const rowEnd = typesSrc.indexOf('Insert: {', rowStart)
  const block = typesSrc.slice(rowStart, rowEnd)
  const cols = new Set<string>()
  for (const m of block.matchAll(/^\s{10}([a-z_][a-z0-9_]*)\??:/gm)) cols.add(m[1])
  return cols.size ? cols : null
}

/** `.from('x')` occurrences, so an embed can be attributed to its source table. */
function sourceTablesIn(src: string): string[] {
  return [...src.matchAll(/\.from\(\s*['"`]([a-z_]+)['"`]/g)].map(m => m[1])
}

interface Embed { file: string; hint: string; embedded: string; sourceTables: string[] }

function collectEmbeds(): Embed[] {
  const out: Embed[] = []
  for (const [path, src] of Object.entries(serviceFiles)) {
    const file = path.replace(/^\.\.\//, '')
    const sourceTables = [...new Set(sourceTablesIn(src))]
    // Both hinted forms, aliased or bare:
    //   requester:profiles!requested_by(...)
    //   profiles!assigned_to_id(...)
    // The alias is optional, so it must not be required by the pattern —
    // requiring it silently skipped every bare embed, which is most of them.
    const matches = [...src.matchAll(/(?:[a-z_]+:)?([a-z_]+)!([a-z_]+)\s*\(/g)]

    // An embed can be NESTED, e.g. task_followers → event_tasks!task_id →
    // profiles!assigned_to_id. The inner hint belongs to event_tasks, not to
    // the file's `.from()` table, so embedded tables are candidate sources
    // too. Without this, every nested embed reads as a false positive.
    const candidates = [...new Set([...sourceTables, ...matches.map(m => m[1])])]

    for (const m of matches) {
      out.push({ file, embedded: m[1], hint: m[2], sourceTables: candidates })
    }
  }
  return out
}

describe('PostgREST embed hints name real columns', () => {
  const embeds = collectEmbeds()

  it('finds embeds to check (guards against the regex silently matching nothing)', () => {
    expect(embeds.length).toBeGreaterThan(0)
  })

  it('every embed hint names a column that exists somewhere in the schema', () => {
    // Deliberately schema-wide rather than per-source-table.
    //
    // Attributing an embed to its source table needs a real parse of the
    // select string: hints nest (task_followers → event_tasks!task_id →
    // profiles!assigned_to_id) and several services compose selects from
    // shared constants, so file-level heuristics produce false positives —
    // which train people to ignore the test.
    //
    // Schema-wide still catches the class that actually bites: a hint naming
    // a column that was renamed, removed, or simply mistyped.
    const allColumns = new Set<string>()
    for (const t of allTables()) for (const c of columnsOf(t) ?? []) allColumns.add(c)

    const bad = embeds
      .filter(e => {
        if (allColumns.has(e.hint)) return false
        // Constraint-name form: `events!event_upsells_target_event_id_fkey`.
        // Used when a table has two FKs to the same target and a bare column
        // hint would be ambiguous.
        if (e.hint.endsWith('_fkey')) return false
        return true
      })
      .map(e => `${e.file}: ${e.embedded}!${e.hint} — "${e.hint}" is not a column on any table`)

    expect(bad, `\n${bad.join('\n')}`).toEqual([])
  })

  it('the embedded table exists in the schema', () => {
    const bad = embeds
      .filter(e => columnsOf(e.embedded) === null)
      .map(e => `${e.file}: embeds unknown table "${e.embedded}"`)

    expect(bad, `\n${bad.join('\n')}`).toEqual([])
  })
})
