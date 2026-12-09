import { supabase } from '../lib/supabase'
import type {
  TaskChecklistItem, TaskComment, TaskCommentMention,
  TaskAttachment, TaskFollower, TaskTagLink, ProfileRef,
} from '../types'

/** Storage bucket for task attachments. Must exist in the Supabase dashboard. */
const ATTACHMENT_BUCKET = 'task-attachments'
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024
/** Long enough to open or download a file, short enough that a leaked link dies. */
const SIGNED_URL_TTL = 60 * 60

/**
 * `task_attachments.file_url` holds the object path. Older rows may hold a full
 * public URL, so accept either and always return a bucket-relative path.
 */
function toStoragePath(value: string): string {
  const marker = `/${ATTACHMENT_BUCKET}/`
  const idx = value.indexOf(marker)
  return idx === -1 ? value : value.slice(idx + marker.length)
}

/**
 * Mints a signed link per attachment in one batch call. A failure here is not
 * fatal — the row still renders, just without a working link.
 */
async function attachSignedUrls<T extends { file_url: string }>(
  rows: T[],
): Promise<(T & { signed_url: string | null })[]> {
  if (!rows.length) return []
  const { data } = await supabase.storage
    .from(ATTACHMENT_BUCKET)
    .createSignedUrls(rows.map(r => toStoragePath(r.file_url)), SIGNED_URL_TTL)

  return rows.map((row, i) => ({ ...row, signed_url: data?.[i]?.signedUrl ?? null }))
}

export const taskChecklistService = {
  async listByTask(taskId: string) {
    const { data, error } = await supabase
      .from('task_checklist_items')
      .select('*')
      .eq('task_id', taskId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
    if (error) throw error
    return data as TaskChecklistItem[]
  },

  async create(payload: Partial<TaskChecklistItem>) {
    const { data, error } = await supabase
      .from('task_checklist_items')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data as TaskChecklistItem
  },

  async update(id: string, payload: Partial<TaskChecklistItem>) {
    const { data, error } = await supabase
      .from('task_checklist_items')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update(payload as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as TaskChecklistItem
  },

  async remove(id: string) {
    const { error } = await supabase.from('task_checklist_items').delete().eq('id', id)
    if (error) throw error
  },

  async toggle(id: string, isDone: boolean, userId: string) {
    const { data, error } = await supabase
      .from('task_checklist_items')
      .update({
        is_done: isDone,
        completed_at: isDone ? new Date().toISOString() : null,
        completed_by: isDone ? userId : null,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as TaskChecklistItem
  },

  /** Writes the array index of each id back as its sort_order. */
  async reorder(orderedIds: string[]) {
    await Promise.all(
      orderedIds.map((id, index) =>
        supabase
          .from('task_checklist_items')
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .update({ sort_order: index } as any)
          .eq('id', id)
          .then(({ error }) => { if (error) throw error }),
      ),
    )
  },
}

export const taskCommentService = {
  async listByTask(taskId: string) {
    const { data, error } = await supabase
      .from('task_comments')
      .select('*, author:profiles!author_id(id, full_name, avatar_url)')
      .eq('task_id', taskId)
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []) as unknown as (TaskComment & { author: ProfileRef | null })[]
  },

  async create(payload: Partial<TaskComment>) {
    const { data, error } = await supabase
      .from('task_comments')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .insert(payload as any)
      .select()
      .single()
    if (error) throw error
    return data as TaskComment
  },

  async update(id: string, body: string) {
    const { data, error } = await supabase
      .from('task_comments')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .update({ body } as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as TaskComment
  },

  async remove(id: string) {
    const { error } = await supabase.from('task_comments').delete().eq('id', id)
    if (error) throw error
  },

  /** Bulk-inserts mentions; the (comment_id, mentioned_id) unique index dedupes. */
  async addMentions(commentId: string, orgId: string, userIds: string[]) {
    if (!userIds.length) return [] as TaskCommentMention[]
    const rows = userIds.map(id => ({
      comment_id: commentId,
      organization_id: orgId,
      mentioned_id: id,
    }))
    const { data, error } = await supabase
      .from('task_comment_mentions')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .upsert(rows as any, { onConflict: 'comment_id,mentioned_id', ignoreDuplicates: true })
      .select()
    if (error) throw error
    return (data ?? []) as TaskCommentMention[]
  },
}

export const taskAttachmentService = {
  async listByTask(taskId: string) {
    const { data, error } = await supabase
      .from('task_attachments')
      .select('*, uploader:profiles!uploaded_by(id, full_name, avatar_url)')
      .eq('task_id', taskId)
      .order('created_at', { ascending: false })
    if (error) throw error

    const rows = (data ?? []) as unknown as (TaskAttachment & { uploader: ProfileRef | null })[]
    return attachSignedUrls(rows)
  },

  /**
   * Attachments across many tasks in one query — used by the project Files tab,
   * since `task_attachments` has no project_id of its own.
   */
  async listByTaskIds(taskIds: string[]) {
    if (!taskIds.length) return []
    const { data, error } = await supabase
      .from('task_attachments')
      .select('*, uploader:profiles!uploaded_by(id, full_name, avatar_url)')
      .in('task_id', taskIds)
      .order('created_at', { ascending: false })
    if (error) throw error

    const rows = (data ?? []) as unknown as (TaskAttachment & { uploader: ProfileRef | null })[]
    return attachSignedUrls(rows)
  },

  async upload(
    file: File,
    taskId: string,
    orgId: string,
    userId: string,
    capturedOnClose = false,
  ) {
    if (file.size > MAX_ATTACHMENT_SIZE) {
      throw new Error('File size must be under 10 MB')
    }

    const path = `${orgId}/${taskId}/${crypto.randomUUID()}-${file.name}`

    const { error: uploadError } = await supabase.storage
      .from(ATTACHMENT_BUCKET)
      .upload(path, file, { upsert: false })
    if (uploadError) {
      throw new Error(
        `Upload failed: ${uploadError.message}. ` +
        `If this says the bucket was not found, create a "${ATTACHMENT_BUCKET}" bucket in the Supabase dashboard.`,
      )
    }

    const { data, error } = await supabase
      .from('task_attachments')
      .insert({
        organization_id: orgId,
        task_id: taskId,
        // Stores the object PATH, not a URL. Links are signed on read so they
        // expire and stay subject to storage RLS.
        file_url: path,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type || null,
        captured_on_close: capturedOnClose,
        uploaded_by: userId,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any)
      .select()
      .single()
    if (error) {
      // Row insert failed, so don't leave the uploaded object orphaned.
      await supabase.storage.from(ATTACHMENT_BUCKET).remove([path])
      throw error
    }
    return data as TaskAttachment
  },

  async remove(id: string, filePath: string) {
    await supabase.storage.from(ATTACHMENT_BUCKET).remove([toStoragePath(filePath)])
    const { error } = await supabase.from('task_attachments').delete().eq('id', id)
    if (error) throw error
  },

  /** A fresh signed link for one attachment, for download-on-click. */
  async signedUrl(filePath: string, expiresInSeconds = SIGNED_URL_TTL) {
    const { data, error } = await supabase.storage
      .from(ATTACHMENT_BUCKET)
      .createSignedUrl(toStoragePath(filePath), expiresInSeconds)
    if (error) throw error
    return data.signedUrl
  },
}

export const taskFollowerService = {
  async listByTask(taskId: string) {
    const { data, error } = await supabase
      .from('task_followers')
      .select('*, follower:profiles!follower_id(id, full_name, avatar_url)')
      .eq('task_id', taskId)
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []) as unknown as (TaskFollower & { follower: ProfileRef | null })[]
  },

  async follow(taskId: string, orgId: string, userId: string) {
    const { error } = await supabase
      .from('task_followers')
      .upsert(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        { task_id: taskId, organization_id: orgId, follower_id: userId } as any,
        { onConflict: 'task_id,follower_id', ignoreDuplicates: true },
      )
    if (error) throw error
  },

  async unfollow(taskId: string, userId: string) {
    const { error } = await supabase
      .from('task_followers')
      .delete()
      .eq('task_id', taskId)
      .eq('follower_id', userId)
    if (error) throw error
  },

  /** The tasks this user follows, shaped like tasksService.listByOrg rows. */
  async listFollowedTasks(orgId: string, userId: string) {
    const { data, error } = await supabase
      .from('task_followers')
      .select(`
        task_id,
        event_tasks!task_id (
          *,
          profiles!assigned_to_id(full_name, job_title),
          events(title, start_datetime)
        )
      `)
      .eq('organization_id', orgId)
      .eq('follower_id', userId)
    if (error) throw error
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data ?? []).map((r: any) => r.event_tasks).filter(Boolean)
  },
}

/** A tag link with its tag resolved — `task_tag_links.tag_id` has a real FK, so this embeds. */
export type TaskTagLinkWithTag = TaskTagLink & {
  tag: { id: string; name: string; color: string } | null
}

export const taskTagLinkService = {
  async listByTask(taskId: string) {
    const { data, error } = await supabase
      .from('task_tag_links')
      .select('*, tag:task_tags(*)')
      .eq('task_id', taskId)
    if (error) throw error
    return data as TaskTagLinkWithTag[]
  },

  /**
   * Every tag link in the org, in one query.
   *
   * Analytics needs the tag of every task at once; calling listByTask per row
   * would be one request per task. Callers join this to their task list client
   * side by `task_id`.
   */
  async listByOrg(organizationId: string) {
    const { data, error } = await supabase
      .from('task_tag_links')
      .select('*, tag:task_tags(id, name, color)')
      .eq('organization_id', organizationId)
    if (error) throw error
    return data as TaskTagLinkWithTag[]
  },

  /** Replaces the task's whole tag set, adding and removing only what changed. */
  async setTags(taskId: string, orgId: string, tagIds: string[]) {
    const { data: existing, error: readError } = await supabase
      .from('task_tag_links')
      .select('id, tag_id')
      .eq('task_id', taskId)
    if (readError) throw readError

    const current = (existing ?? []) as { id: string; tag_id: string }[]
    const keep = new Set(tagIds)

    const toRemove = current.filter(r => !keep.has(r.tag_id)).map(r => r.id)
    if (toRemove.length) {
      const { error } = await supabase.from('task_tag_links').delete().in('id', toRemove)
      if (error) throw error
    }

    const existingIds = new Set(current.map(r => r.tag_id))
    const toAdd = tagIds.filter(id => !existingIds.has(id))
    if (toAdd.length) {
      const rows = toAdd.map(tagId => ({
        task_id: taskId,
        organization_id: orgId,
        tag_id: tagId,
      }))
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await supabase.from('task_tag_links').insert(rows as any)
      if (error) throw error
    }
  },
}
