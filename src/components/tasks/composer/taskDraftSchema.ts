import { z } from 'zod'

const PRIORITIES = ['critical', 'high', 'medium', 'low'] as const
const STATUSES = ['pending', 'in_progress', 'completed', 'overdue', 'blocked', 'cancelled'] as const

export const taskDraftSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  deadline: z.string().refine(v => !isNaN(Date.parse(v)), 'Invalid date').nullable(),
  priority: z.enum(PRIORITIES).nullable(),
  status: z.enum(STATUSES),
})
