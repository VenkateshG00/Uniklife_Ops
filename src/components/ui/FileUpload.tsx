import { useCallback, useRef, useState } from 'react'
import { Upload, File, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { cn } from '../../lib/utils'
import { uploadFile, formatFileSize } from '../../lib/fileUpload'

interface FileUploadProps {
  bucket: string
  orgId: string
  folder?: string
  onUploaded: (url: string, name: string) => void
  accept?: string
  maxSizeMB?: number
  className?: string
}

export function FileUpload({
  bucket,
  orgId,
  folder,
  onUploaded,
  accept,
  maxSizeMB = 10,
  className,
}: FileUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handle = useCallback(
    async (file: File) => {
      if (file.size > maxSizeMB * 1024 * 1024) {
        toast.error(`File too large (max ${maxSizeMB} MB)`)
        return
      }
      setUploading(true)
      try {
        const { url } = await uploadFile(bucket, orgId, file, folder)
        onUploaded(url, file.name)
        toast.success(`Uploaded ${file.name}`)
      } catch (err) {
        toast.error((err as Error).message || 'Upload failed')
      } finally {
        setUploading(false)
      }
    },
    [bucket, orgId, folder, onUploaded, maxSizeMB],
  )

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      const file = e.dataTransfer.files[0]
      if (file) handle(file)
    },
    [handle],
  )

  const onChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handle(file)
      e.target.value = ''
    },
    [handle],
  )

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Upload file — drop files here or click to browse"
      onDragOver={e => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click() } }}
      className={cn(
        'relative cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500',
        dragOver
          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/20'
          : 'border-slate-300 dark:border-slate-600 hover:border-brand-400 dark:hover:border-brand-500',
        uploading && 'pointer-events-none opacity-60',
        className,
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={onChange}
        className="hidden"
        aria-label="Choose file to upload"
        tabIndex={-1}
      />

      {uploading ? (
        <Loader2 className="w-8 h-8 mx-auto text-brand-500 animate-spin" />
      ) : dragOver ? (
        <File className="w-8 h-8 mx-auto text-brand-500" />
      ) : (
        <Upload className="w-8 h-8 mx-auto text-slate-400 dark:text-slate-500" />
      )}

      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        {uploading ? 'Uploading…' : 'Drop files here or click to upload'}
      </p>
      <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
        Max {formatFileSize(maxSizeMB * 1024 * 1024)}
      </p>
    </div>
  )
}
