import { describe, it, expect } from 'vitest'
import { taskDraftSchema } from '../taskDraftSchema'

describe('taskDraftSchema', () => {
  const valid = { title: 'Fix lights', deadline: null, priority: 'high' as const, status: 'pending' as const }

  it('accepts a valid draft', () => {
    expect(taskDraftSchema.safeParse(valid).success).toBe(true)
  })

  it('rejects an empty title', () => {
    const r = taskDraftSchema.safeParse({ ...valid, title: '' })
    expect(r.success).toBe(false)
    if (!r.success) expect(r.error.issues[0].message).toBe('Title is required')
  })

  it('rejects a whitespace-only title', () => {
    expect(taskDraftSchema.safeParse({ ...valid, title: '   ' }).success).toBe(false)
  })

  it('rejects an invalid status', () => {
    expect(taskDraftSchema.safeParse({ ...valid, status: 'todo' }).success).toBe(false)
  })

  it('rejects an invalid priority', () => {
    expect(taskDraftSchema.safeParse({ ...valid, priority: 'urgent' }).success).toBe(false)
  })

  it('accepts null priority', () => {
    expect(taskDraftSchema.safeParse({ ...valid, priority: null }).success).toBe(true)
  })

  it('accepts null deadline', () => {
    expect(taskDraftSchema.safeParse({ ...valid, deadline: null }).success).toBe(true)
  })

  it('accepts a valid ISO deadline', () => {
    expect(taskDraftSchema.safeParse({ ...valid, deadline: '2026-03-15T10:00:00Z' }).success).toBe(true)
  })

  it('rejects an invalid deadline string', () => {
    expect(taskDraftSchema.safeParse({ ...valid, deadline: 'not-a-date' }).success).toBe(false)
  })
})
