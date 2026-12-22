import { useState } from 'react'
import {
  FileText, Plus, Trash2, ExternalLink, Loader2, X,
  FileSignature, Shield, LayoutGrid, BookOpen,
  Wrench, Palette, Receipt, FileSpreadsheet, File,
} from 'lucide-react'
import { cn, formatDateTime } from '../../lib/utils'
import { useEventDocuments, useUploadEventDocument, useDeleteEventDocument } from '../../hooks/useEventFeatures'
import type { DocumentCategory } from '../../types'

interface Props {
  eventId: string
  isAdmin: boolean
}

const DOC_CATEGORIES: { value: DocumentCategory; label: string; icon: typeof FileText; color: string }[] = [
  { value: 'contract',    label: 'Contract',    icon: FileSignature,   color: 'text-brand-500' },
  { value: 'permit',      label: 'Permit',      icon: Shield,          color: 'text-purple-500' },
  { value: 'insurance',   label: 'Insurance',   icon: Shield,          color: 'text-blue-500' },
  { value: 'floor_plan',  label: 'Floor Plan',  icon: LayoutGrid,      color: 'text-emerald-500' },
  { value: 'sop',         label: 'SOP',         icon: BookOpen,        color: 'text-amber-500' },
  { value: 'runbook',     label: 'Runbook',     icon: Wrench,          color: 'text-teal-500' },
  { value: 'creative',    label: 'Creative',    icon: Palette,         color: 'text-pink-500' },
  { value: 'invoice',     label: 'Invoice',     icon: FileSpreadsheet, color: 'text-indigo-500' },
  { value: 'receipt',     label: 'Receipt',     icon: Receipt,         color: 'text-orange-500' },
  { value: 'general',     label: 'General',     icon: File,            color: 'text-slate-500' },
]

const CAT_MAP = Object.fromEntries(DOC_CATEGORIES.map(c => [c.value, c]))

export function EventDocumentsPanel({ eventId, isAdmin }: Props) {
  const { data: docs = [], isLoading } = useEventDocuments(eventId)
  const upload = useUploadEventDocument(eventId)
  const del = useDeleteEventDocument(eventId)

  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [fileUrl, setFileUrl] = useState('')
  const [fileName, setFileName] = useState('')
  const [category, setCategory] = useState<DocumentCategory>('general')
  const [notes, setNotes] = useState('')

  function handleAdd() {
    if (!title || !fileUrl) return
    upload.mutate(
      {
        title,
        file_url: fileUrl,
        file_name: fileName || title,
        category,
        notes: notes || undefined,
      },
      {
        onSuccess: () => {
          setShowForm(false)
          setTitle('')
          setFileUrl('')
          setFileName('')
          setCategory('general')
          setNotes('')
        },
      }
    )
  }

  if (isLoading) {
    return <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-brand-500" /></div>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{docs.length} document{docs.length !== 1 ? 's' : ''}</p>
        {isAdmin && !showForm && (
          <button onClick={() => setShowForm(true)} className="btn btn-primary btn-sm flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add Document
          </button>
        )}
      </div>

      {showForm && (
        <div className="card p-4 space-y-3 border-brand-200 border">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-semibold">Add Document</h3>
            <button onClick={() => setShowForm(false)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Title *</span>
              <input value={title} onChange={e => setTitle(e.target.value)} className="input text-sm w-full" placeholder="Document title" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Category</span>
              <select value={category} onChange={e => setCategory(e.target.value as DocumentCategory)} className="input text-sm w-full">
                {DOC_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-500 mb-1 block">File URL *</span>
              <input value={fileUrl} onChange={e => setFileUrl(e.target.value)} className="input text-sm w-full" placeholder="https://..." />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">File Name</span>
              <input value={fileName} onChange={e => setFileName(e.target.value)} className="input text-sm w-full" placeholder="document.pdf" />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-500 mb-1 block">Notes</span>
              <input value={notes} onChange={e => setNotes(e.target.value)} className="input text-sm w-full" placeholder="Optional notes..." />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowForm(false)} className="btn btn-ghost btn-sm">Cancel</button>
            <button onClick={handleAdd} disabled={!title || !fileUrl || upload.isPending} className="btn btn-primary btn-sm">
              {upload.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Add'}
            </button>
          </div>
        </div>
      )}

      {docs.length === 0 && !showForm ? (
        <p className="text-xs text-slate-400 py-6 text-center">No documents uploaded yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {docs.map(doc => {
            const cat = CAT_MAP[doc.category] ?? CAT_MAP.general!
            const Icon = cat.icon
            return (
              <div key={doc.id} className="card p-4 flex flex-col gap-2 group">
                <div className="flex items-start gap-2">
                  <div className={cn('p-2 rounded-lg bg-slate-50 dark:bg-slate-800', cat.color)}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{doc.title}</p>
                    <p className="text-[10px] text-slate-400 uppercase font-medium">{cat.label}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-500 truncate">{doc.file_name}</p>
                {doc.notes && <p className="text-xs text-slate-400 line-clamp-2">{doc.notes}</p>}
                <div className="flex items-center justify-between mt-auto pt-2 border-t border-slate-100 dark:border-slate-700">
                  <span className="text-[10px] text-slate-400">
                    {doc.uploader?.full_name ?? 'Unknown'} · {formatDateTime(doc.created_at)}
                  </span>
                  <div className="flex gap-1">
                    <a
                      href={doc.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 text-slate-400 hover:text-brand-600"
                      title="Open"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    {isAdmin && (
                      <button
                        onClick={() => { if (confirm('Delete this document?')) del.mutate(doc.id) }}
                        className="p-1 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
