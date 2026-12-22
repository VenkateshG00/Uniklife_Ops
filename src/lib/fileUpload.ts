import { supabase } from './supabase'

export async function uploadFile(
  bucket: string,
  orgId: string,
  file: File,
  folder?: string,
): Promise<{ path: string; url: string }> {
  const ts = Date.now()
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const dir = folder ? `${orgId}/${folder}` : orgId
  const path = `${dir}/${ts}_${safe}`

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  })
  if (error) throw error

  const url = await getFileUrl(bucket, path)
  return { path, url }
}

export async function deleteFile(bucket: string, path: string): Promise<void> {
  const { error } = await supabase.storage.from(bucket).remove([path])
  if (error) throw error
}

export async function getFileUrl(bucket: string, path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 3600)
  if (error) throw error
  return data.signedUrl
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
