import { useRef, useState } from 'react'
import { Paperclip, Upload, Trash2, FileText, Loader2 } from 'lucide-react'
import {
  useTaskAttachments, useUploadTaskAttachment, useDeleteTaskAttachment,
} from '../../../hooks/useTaskContent'
import { DetailSection } from './DetailSection'
import { timeAgo, cn } from '../../../lib/utils'

function formatSize(bytes?: number | null) {
  if (bytes == null) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export interface TaskAttachmentsSectionProps {
  taskId: string
}

export function TaskAttachmentsSection({ taskId }: TaskAttachmentsSectionProps) {
  const { data: files = [] } = useTaskAttachments(taskId)
  const upload = useUploadTaskAttachment(taskId)
  const remove = useDeleteTaskAttachment(taskId)

  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const send = (list: FileList | null) => {
    if (!list?.length) return
    Array.from(list).forEach(file => upload.mutate({ file }))
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <DetailSection title="Attachments" icon={Paperclip} count={files.length}>
      <div className="flex flex-col gap-2">
        {(files as any[]).map(f => (
          <div
            key={f.id}
            className="group flex items-center gap-3 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700"
          >
            <FileText className="w-4 h-4 text-slate-400 shrink-0" />
            <div className="flex-1 min-w-0">
              {f.signed_url ? (
                <a
                  href={f.signed_url}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-sm font-semibold text-brand-600 hover:underline truncate dark:text-brand-400"
                >
                  {f.file_name}
                </a>
              ) : (
                // Signing failed; show the name rather than a link that 404s.
                <span className="block text-sm font-semibold text-slate-700 truncate dark:text-slate-200">
                  {f.file_name}
                </span>
              )}
              <p className="text-xs text-slate-400 truncate">
                {[formatSize(f.file_size), f.uploader?.full_name, timeAgo(f.created_at)]
                  .filter(Boolean).join(' · ')}
              </p>
            </div>
            <button
              onClick={() => remove.mutate({ id: f.id, fileUrl: f.file_url })}
              title="Remove file"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 opacity-0 group-hover:opacity-100 hover:text-red-500 hover:bg-red-50 transition-all shrink-0 dark:text-slate-600 dark:hover:bg-red-950/40"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {/*
          A real button, not a div: the hidden file input is the only other way
          to browse, so this click was the sole upload path and keyboard users
          could not reach it. Drag handlers are valid on a button, and Enter /
          Space now come for free.
        */}
        <button
          type="button"
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); send(e.dataTransfer.files) }}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'w-full flex flex-col items-center justify-center gap-1 py-5 rounded-lg border border-dashed cursor-pointer transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800',
            dragging
              ? 'border-brand-400 bg-brand-50/50 dark:border-brand-500 dark:bg-brand-950/20'
              : 'border-slate-300 hover:border-brand-400 dark:border-slate-600 dark:hover:border-brand-500',
          )}
        >
          {upload.isPending ? (
            <>
              <Loader2 className="w-5 h-5 text-brand-500 animate-spin" />
              <span className="text-xs text-slate-500 dark:text-slate-400">Uploading…</span>
            </>
          ) : (
            <>
              <Upload className="w-5 h-5 text-slate-400" />
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Drop a file here, or click to browse
              </span>
              <span className="text-[11px] text-slate-400">Up to 10 MB</span>
            </>
          )}
        </button>

        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={e => send(e.target.files)}
        />
      </div>
    </DetailSection>
  )
}
