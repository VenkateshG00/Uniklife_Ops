import * as XLSX from 'xlsx'
import { tasksService } from '../services/tasks'

export interface ImportResult {
  total: number
  created: number
  skipped: number
  errors: string[]
}

interface RawRow {
  Title?: string
  title?: string
  Status?: string
  status?: string
  Priority?: string
  priority?: string
  Deadline?: string
  deadline?: string
  Description?: string
  description?: string
}

const VALID_STATUSES = ['pending', 'todo', 'in_progress', 'review', 'completed', 'blocked', 'cancelled']
const VALID_PRIORITIES = ['critical', 'high', 'medium', 'low']

function normalizeStatus(raw?: string): string {
  if (!raw) return 'pending'
  const lower = raw.toLowerCase().trim().replace(/\s+/g, '_')
  return VALID_STATUSES.includes(lower) ? lower : 'pending'
}

function normalizePriority(raw?: string): string {
  if (!raw) return 'medium'
  const lower = raw.toLowerCase().trim()
  return VALID_PRIORITIES.includes(lower) ? lower : 'medium'
}

function parseDeadline(raw?: string): string | null {
  if (!raw) return null
  const d = new Date(raw)
  return isNaN(d.getTime()) ? null : d.toISOString()
}

export async function importTasksFromFile(
  file: File,
  orgId: string,
  userId: string,
): Promise<ImportResult> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true })

  const sheetName = workbook.SheetNames[0]
  if (!sheetName) throw new Error('No sheets found in file')

  const rows = XLSX.utils.sheet_to_json<RawRow>(workbook.Sheets[sheetName])
  if (rows.length === 0) throw new Error('No data rows found')

  const result: ImportResult = { total: rows.length, created: 0, skipped: 0, errors: [] }

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const title = (row.Title ?? row.title ?? '').trim()

    if (!title || title.length < 2) {
      result.skipped++
      result.errors.push(`Row ${i + 2}: empty or too-short title, skipped`)
      continue
    }

    try {
      await tasksService.create({
        title,
        status: normalizeStatus(row.Status ?? row.status) as any,
        priority: normalizePriority(row.Priority ?? row.priority) as any,
        deadline: parseDeadline(row.Deadline ?? row.deadline),
        description: (row.Description ?? row.description ?? '') || undefined,
        category: 'general',
        organization_id: orgId,
        created_by: userId,
      } as any)
      result.created++
    } catch (err) {
      result.errors.push(`Row ${i + 2} "${title}": ${(err as Error).message}`)
    }
  }

  return result
}
