import { useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Search, Plus, LayoutGrid, List as ListIcon, FileText, FileImage, FileVideo,
  FileArchive, FileSpreadsheet, File as FileIcon, Download, FolderOpen, X, Loader2,
} from 'lucide-react'

import { cn, timeAgo, formatDate } from '../../lib/utils'
import { Modal } from '../../components/ui/Modal'
import { useProjectAttachments, useUploadTaskAttachment } from '../../hooks/useTaskContent'
import { useProjectTasks } from '../../hooks/useTasks'

type SubTab = 'files' | 'docs'
type MediaMode = 'media' | 'link'
type ViewMode = 'grid' | 'list'

const CARD = 'bg-white rounded-2xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700'
const SELECT =
  'rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 ' +
  'focus:outline-none focus:ring-2 focus:ring-brand-500/30 ' +
  'dark:bg-slate-800 dark:border-slate-600 dark:text-slate-300'

interface AttachmentRow {
  id: string
  task_id: string
  task_title: string | null
  file_name: string
  file_size: number | null
  mime_type: string | null
  created_at: string
  signed_url: string | null
  uploader?: { full_name: string } | null
}

/** Coarse bucket used by the type filter and the icon. */
function kindOf(row: { mime_type: string | null; file_name: string }): string {
  const mime = row.mime_type ?? ''
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/')) return 'video'
  if (mime.startsWith('audio/')) return 'audio'
  if (mime === 'application/pdf') return 'pdf'
  if (/sheet|excel|csv/.test(mime)) return 'spreadsheet'
  if (/zip|compressed|tar/.test(mime)) return 'archive'
  if (mime.startsWith('text/') || /document|word/.test(mime)) return 'document'

  const ext = row.file_name.split('.').pop()?.toLowerCase() ?? ''
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'heic'].includes(ext)) return 'image'
  if (['mp4', 'mov', 'webm', 'avi'].includes(ext)) return 'video'
  if (['mp3', 'wav', 'm4a'].includes(ext)) return 'audio'
  if (ext === 'pdf') return 'pdf'
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'spreadsheet'
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'archive'
  if (['doc', 'docx', 'txt', 'md'].includes(ext)) return 'document'
  return 'other'
}

const KIND_ICON: Record<string, typeof FileIcon> = {
  image: FileImage,
  video: FileVideo,
  audio: FileVideo,
  pdf: FileText,
  spreadsheet: FileSpreadsheet,
  archive: FileArchive,
  document: FileText,
  other: FileIcon,
}

const KIND_LABEL: Record<string, string> = {
  image: 'Image',
  video: 'Video',
  audio: 'Audio',
  pdf: 'PDF',
  spreadsheet: 'Spreadsheet',
  archive: 'Archive',
  document: 'Document',
  other: 'File',
}

function formatSize(bytes: number | null): string {
  if (bytes === null || bytes === undefined) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/* ── Upload picker ──────────────────────────────────────────────────────── */

function UploadModal({
  open, onClose, tasks,
}: {
  open: boolean
  onClose: () => void
  tasks: { id: string; title: string }[]
}) {
  const [taskId, setTaskId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const upload = useUploadTaskAttachment(taskId)

  function close() {
    setTaskId('')
    setFile(null)
    onClose()
  }

  async function submit() {
    if (!taskId || !file) return
    await upload.mutateAsync({ file })
    close()
  }

  return (
    <Modal open={open} onClose={close} title="Add a file" size="md">
      <div className="flex flex-col gap-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Files attach to a task, so pick the task this belongs to.
        </p>

        <div>
          <label htmlFor="upload-task" className="label">Task</label>
          <select
            id="upload-task"
            value={taskId}
            onChange={e => setTaskId(e.target.value)}
            className="input"
          >
            <option value="">Select a task…</option>
            {tasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="upload-file" className="label">File</label>
          <input
            id="upload-file"
            ref={inputRef}
            type="file"
            onChange={e => setFile(e.target.files?.[0] ?? null)}
            className="input"
          />
          {file && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {file.name} · {formatSize(file.size)}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
          <button type="button" onClick={close} className="btn btn-secondary">Cancel</button>
          <button
            type="button"
            onClick={submit}
            disabled={!taskId || !file || upload.isPending}
            className="btn btn-primary"
          >
            {upload.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Uploading…</> : 'Upload'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

/* ── Page ───────────────────────────────────────────────────────────────── */

export function ProjectFilesPage() {
  const { projectId = '' } = useParams()

  const [tab, setTab] = useState<SubTab>('files')
  const [mode, setMode] = useState<MediaMode>('media')
  const [source, setSource] = useState('all')
  const [type, setType] = useState('all')
  const [view, setView] = useState<ViewMode>('grid')
  const [search, setSearch] = useState('')
  const [uploadOpen, setUploadOpen] = useState(false)

  const { data: tasks = [] } = useProjectTasks(projectId, { includeSubtasks: true })
  const { data: raw = [], isLoading } = useProjectAttachments(projectId)

  const files = raw as unknown as AttachmentRow[]
  const taskOptions = (tasks as { id: string; title: string }[]).map(t => ({ id: t.id, title: t.title }))

  const sources = useMemo(() => {
    const set = new Set<string>()
    for (const f of files) if (f.task_title) set.add(f.task_title)
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [files])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return files.filter(f => {
      // "Link" mode is for shared URLs, which we do not store yet.
      if (mode === 'link') return false
      if (source !== 'all' && f.task_title !== source) return false
      if (type !== 'all' && kindOf(f) !== type) return false
      if (q && !f.file_name.toLowerCase().includes(q) && !(f.task_title ?? '').toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [files, mode, source, type, search])

  const tabBtn = (value: SubTab, label: string) => (
    <button
      key={value}
      type="button"
      onClick={() => setTab(value)}
      className={cn(
        'px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors',
        tab === value
          ? 'bg-slate-100 text-slate-900 dark:bg-slate-700 dark:text-slate-100'
          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
      )}
    >
      {label}
    </button>
  )

  return (
    <main className="p-4 md:p-6 flex flex-col gap-4 max-w-[1600px] w-full mx-auto">
      <div className="flex items-center gap-1">
        {tabBtn('files', 'Files')}
        {tabBtn('docs', 'Docs')}
      </div>

      {tab === 'docs' ? (
        <div className={cn(CARD, 'py-24 text-center')}>
          <FileText className="w-8 h-8 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-slate-400 dark:text-slate-500">Coming in a later phase.</p>
        </div>
      ) : (
        <>
          {/* Toolbar */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-700">
              {(['media', 'link'] as MediaMode[]).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={cn(
                    'rounded-lg px-4 py-1.5 text-sm font-semibold capitalize transition-colors',
                    m === mode
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
                  )}
                >
                  {m}
                </button>
              ))}
            </div>

            <select value={source} onChange={e => setSource(e.target.value)} className={SELECT}>
              <option value="all">All sources</option>
              {sources.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <select value={type} onChange={e => setType(e.target.value)} className={SELECT}>
              <option value="all">All types</option>
              {Object.entries(KIND_LABEL).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </select>

            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-600 overflow-hidden">
              {([['grid', LayoutGrid], ['list', ListIcon]] as const).map(([v, Icon]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  aria-label={`${v} view`}
                  className={cn(
                    'w-9 h-9 flex items-center justify-center transition-colors',
                    view === v
                      ? 'bg-slate-100 text-slate-900 dark:bg-slate-700 dark:text-slate-100'
                      : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50',
                  )}
                >
                  <Icon className="w-4 h-4" />
                </button>
              ))}
            </div>

            <span className="flex-1" />

            <span className="text-sm text-slate-500 dark:text-slate-400">
              {visible.length} file{visible.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              disabled={taskOptions.length === 0}
              title={taskOptions.length === 0 ? 'Create a task first — files attach to a task' : undefined}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>

          {taskOptions.length === 0 && (
            <p className="text-xs text-slate-400 dark:text-slate-500 -mt-2">
              Files attach to a task, so add a task to this project before uploading.
            </p>
          )}

          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search files, links, tasks, or chat..."
              className="input pl-9"
            />
          </div>

          {isLoading ? (
            <div className="py-24 text-center text-sm text-slate-400 dark:text-slate-500">Loading files…</div>
          ) : visible.length === 0 ? (
            <div className={cn(CARD, 'py-20 text-center')}>
              <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-slate-50 dark:bg-slate-700/40 flex items-center justify-center">
                <FolderOpen className="w-9 h-9 text-brand-500" />
              </div>
              <p className="text-lg font-bold text-slate-900 dark:text-slate-100">No media yet</p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                Attach files to this project or share them in the linked channel.
              </p>
            </div>
          ) : view === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {visible.map(f => <FileCard key={f.id} file={f} />)}
            </div>
          ) : (
            <FileTable files={visible} />
          )}
        </>
      )}

      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} tasks={taskOptions} />
    </main>
  )
}

/* ── Views ──────────────────────────────────────────────────────────────── */

function FileCard({ file }: { file: AttachmentRow }) {
  const kind = kindOf(file)
  const Icon = KIND_ICON[kind] ?? FileIcon
  const isImage = kind === 'image' && file.signed_url

  const body = (
    <>
      <div className="h-28 rounded-lg bg-slate-50 dark:bg-slate-700/40 flex items-center justify-center overflow-hidden mb-3">
        {isImage
          ? <img src={file.signed_url!} alt={file.file_name} className="w-full h-full object-cover" />
          : <Icon className="w-8 h-8 text-slate-400 dark:text-slate-500" />}
      </div>
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{file.file_name}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
        {formatSize(file.file_size)} · {file.uploader?.full_name ?? 'Unknown'}
      </p>
      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{timeAgo(file.created_at)}</p>
    </>
  )

  const classes = cn(
    'rounded-xl border border-slate-200 bg-white p-3 min-w-0 block text-left transition-all',
    'hover:border-brand-300 hover:shadow-sm dark:bg-slate-800 dark:border-slate-700 dark:hover:border-brand-700',
  )

  // A missing signed url means signing failed; show the row without a dead link.
  return file.signed_url
    ? <a href={file.signed_url} target="_blank" rel="noreferrer" className={classes}>{body}</a>
    : <div className={cn(classes, 'opacity-70')}>{body}</div>
}

function FileTable({ files }: { files: AttachmentRow[] }) {
  const TH = 'text-left px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400'

  return (
    <div className={cn(CARD, 'overflow-hidden')}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead className="bg-slate-50 dark:bg-slate-700/40">
            <tr>
              <th className={TH}>Name</th>
              <th className={TH}>Type</th>
              <th className={TH}>Size</th>
              <th className={TH}>Uploaded by</th>
              <th className={TH}>Date</th>
              <th className={cn(TH, 'text-right')}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {files.map(f => {
              const kind = kindOf(f)
              const Icon = KIND_ICON[kind] ?? FileIcon
              return (
                <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                  <td className="px-4 py-3 min-w-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0 text-slate-400" />
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {f.file_name}
                      </span>
                    </div>
                    {f.task_title && (
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 pl-6.5 truncate">
                        {f.task_title}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">{KIND_LABEL[kind]}</td>
                  <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">{formatSize(f.file_size)}</td>
                  <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400 truncate">
                    {f.uploader?.full_name ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {formatDate(f.created_at)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {f.signed_url ? (
                      <a
                        href={f.signed_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400"
                      >
                        <Download className="w-3.5 h-3.5" /> Open
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <X className="w-3 h-3" /> Link unavailable
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
