import { useState, useCallback } from 'react'
import {
  FileText, BookOpen, ClipboardList, Layout, Search, Clock, Plus, Trash2, X, Paperclip,
} from 'lucide-react'
import { Header } from '../../components/layout/Header'
import { cn, timeAgo } from '../../lib/utils'
import { useDocuments, useCreateDocument, useDeleteDocument } from '../../hooks/useDocs'
import { CardSkeleton } from '../../components/ui/Skeleton'
import { FileUpload } from '../../components/ui/FileUpload'
import { useAuthStore } from '../../stores/authStore'
import type { DocType } from '../../services/docs'

type Tab = 'all' | 'runbooks' | 'sops' | 'templates'

const TAB_TO_TYPE: Record<Tab, DocType | undefined> = {
  all: undefined,
  runbooks: 'runbook',
  sops: 'sop',
  templates: 'template',
}

const TABS: { key: Tab; label: string; icon: typeof FileText }[] = [
  { key: 'all', label: 'All Documents', icon: FileText },
  { key: 'runbooks', label: 'Runbooks', icon: BookOpen },
  { key: 'sops', label: 'SOPs', icon: ClipboardList },
  { key: 'templates', label: 'Templates', icon: Layout },
]

const TYPE_BADGE: Record<string, { label: string; cls: string }> = {
  runbook: { label: 'Runbook', cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  sop: { label: 'SOP', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  template: { label: 'Template', cls: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300' },
  general: { label: 'General', cls: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300' },
}

function initials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

export function DocsPage() {
  const [tab, setTab] = useState<Tab>('all')
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [attachments, setAttachments] = useState<{ url: string; name: string }[]>([])

  const orgId = useAuthStore(s => s.profile?.organization_id) ?? ''

  const { data: docs = [], isLoading } = useDocuments(TAB_TO_TYPE[tab])
  const createDoc = useCreateDocument()
  const deleteDoc = useDeleteDocument()

  const [form, setForm] = useState({ title: '', description: '', doc_type: 'general' as DocType, category: '' })

  const filtered = docs.filter(d => {
    if (!search) return true
    const q = search.toLowerCase()
    return d.title.toLowerCase().includes(q) || (d.category ?? '').toLowerCase().includes(q)
  })

  const handleFileUploaded = useCallback((url: string, name: string) => {
    setAttachments(prev => [...prev, { url, name }])
  }, [])

  const removeAttachment = useCallback((idx: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== idx))
  }, [])

  const handleCreate = () => {
    if (!form.title.trim()) return
    const descWithAttachments = attachments.length > 0
      ? `${form.description.trim()}\n\n---\nAttachments:\n${attachments.map(a => `- [${a.name}](${a.url})`).join('\n')}`
      : form.description.trim() || undefined
    createDoc.mutate(
      { title: form.title.trim(), description: typeof descWithAttachments === 'string' ? descWithAttachments : undefined, doc_type: form.doc_type, category: form.category.trim() || undefined },
      { onSuccess: () => { setShowCreate(false); setForm({ title: '', description: '', doc_type: 'general', category: '' }); setAttachments([]) } },
    )
  }

  const handleDelete = (id: string, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return
    deleteDoc.mutate(id)
  }

  return (
    <>
      <Header title="Docs" subtitle="Shared documents, runbooks, and SOPs for your events" />

      <main className="p-4 md:p-6 space-y-4">
        {/* Tabs + Search + New */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Document types">
            {TABS.map(t => {
              const Icon = t.icon
              return (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500',
                    tab === t.key
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700',
                  )}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" /> {t.label}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2 sm:ml-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search docs…"
                aria-label="Search documents"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              />
            </div>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" /> New
            </button>
          </div>
        </div>

        {/* Create Form */}
        {showCreate && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">New Document</h3>
              <button onClick={() => setShowCreate(false)} aria-label="Close form" className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"><X className="w-4 h-4 text-slate-400" aria-hidden="true" /></button>
            </div>
            <input
              placeholder="Title"
              aria-label="Document title"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
            />
            <textarea
              placeholder="Description"
              aria-label="Document description"
              rows={2}
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40 resize-none"
            />
            <div className="flex gap-3">
              <select
                value={form.doc_type}
                aria-label="Document type"
                onChange={e => setForm(f => ({ ...f, doc_type: e.target.value as DocType }))}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              >
                <option value="general">General</option>
                <option value="runbook">Runbook</option>
                <option value="sop">SOP</option>
                <option value="template">Template</option>
              </select>
              <input
                placeholder="Category"
                aria-label="Document category"
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              />
            </div>
            {/* Drag-and-drop file attachments */}
            <FileUpload
              bucket="documents"
              orgId={orgId}
              folder="doc-attachments"
              onUploaded={handleFileUploaded}
              className="py-4"
            />
            {attachments.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Attachments ({attachments.length})</p>
                {attachments.map((a, i) => (
                  <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 dark:bg-slate-900 rounded-lg">
                    <Paperclip className="w-3 h-3 text-slate-400 shrink-0" />
                    <a href={a.url} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-600 dark:text-brand-400 hover:underline truncate flex-1">{a.name}</a>
                    <button onClick={() => removeAttachment(i)} className="text-slate-400 hover:text-red-500"><X className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end">
              <button
                onClick={handleCreate}
                disabled={!form.title.trim() || createDoc.isPending}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
              >
                {createDoc.isPending ? 'Creating…' : 'Create Document'}
              </button>
            </div>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
          </div>
        )}

        {/* Empty */}
        {!isLoading && filtered.length === 0 && (
          <div className="text-center py-16">
            <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-slate-500 dark:text-slate-400">No documents found</p>
            <button onClick={() => setShowCreate(true)} className="mt-3 text-sm text-brand-600 dark:text-brand-400 hover:underline font-medium">
              Create your first document
            </button>
          </div>
        )}

        {/* Document Grid */}
        {!isLoading && filtered.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(doc => {
              const badge = TYPE_BADGE[doc.doc_type] ?? TYPE_BADGE.general
              const authorName = doc.author?.full_name ?? 'Unknown'
              return (
                <div
                  key={doc.id}
                  className="group bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 hover:border-brand-300 dark:hover:border-brand-600 transition-colors"
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                      {doc.doc_type === 'runbook' && <BookOpen className="w-4 h-4 text-blue-500" />}
                      {doc.doc_type === 'sop' && <ClipboardList className="w-4 h-4 text-emerald-500" />}
                      {doc.doc_type === 'template' && <Layout className="w-4 h-4 text-violet-500" />}
                      {doc.doc_type === 'general' && <FileText className="w-4 h-4 text-slate-500" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                        {doc.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-md', badge.cls)}>
                          {badge.label}
                        </span>
                        {doc.category && <span className="text-[11px] text-slate-400 dark:text-slate-500">{doc.category}</span>}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(doc.id, doc.title)}
                      aria-label={`Delete ${doc.title}`}
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-400 hover:text-red-500 transition-all focus:outline-none focus:ring-2 focus:ring-red-500 focus:opacity-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {doc.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
                      {doc.description}
                    </p>
                  )}

                  <div className="flex items-center gap-3 text-[11px] text-slate-400 dark:text-slate-500">
                    <div className="flex items-center gap-1">
                      <div className="w-5 h-5 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 flex items-center justify-center text-[9px] font-bold">
                        {initials(authorName)}
                      </div>
                      <span>{authorName.split(' ')[0]}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{timeAgo(doc.updated_at)}</span>
                    </div>
                    {doc.version && (
                      <span className="ml-auto px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 font-mono text-[10px]">
                        {doc.version}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </>
  )
}
