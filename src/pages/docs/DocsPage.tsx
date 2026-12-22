import { useState } from 'react'
import {
  FileText, BookOpen, ClipboardList, Layout, Search, Clock,
} from 'lucide-react'
import { Header } from '../../components/layout/Header'
import { cn, timeAgo } from '../../lib/utils'

type Tab = 'all' | 'runbooks' | 'sops' | 'templates'

type DocType = 'runbook' | 'sop' | 'template'

interface Doc {
  id: string
  title: string
  description: string
  type: DocType
  category: string
  author: string
  updatedAt: string
  version?: string
  stepCount?: number
}

const MOCK_DOCS: Doc[] = [
  { id: '1', title: 'Event Day Operations Runbook', description: 'Step-by-step guide for event day setup, execution, and teardown procedures.', type: 'runbook', category: 'Event Setup', author: 'Venkatesh G', updatedAt: '2026-12-20T10:00:00Z', stepCount: 24 },
  { id: '2', title: 'Vendor Onboarding SOP', description: 'Standard process for onboarding new vendors including KYC, contract signing, and system setup.', type: 'sop', category: 'Vendor Management', author: 'Priya S', updatedAt: '2026-12-18T14:30:00Z', version: 'v2.3' },
  { id: '3', title: 'Safety & Emergency Protocol', description: 'Emergency response procedures, evacuation plans, and safety compliance guidelines.', type: 'runbook', category: 'Safety', author: 'Ravi K', updatedAt: '2026-12-15T09:00:00Z', stepCount: 18 },
  { id: '4', title: 'Budget Approval Workflow', description: 'Standard operating procedure for budget item submission, review, and approval cycles.', type: 'sop', category: 'Finance', author: 'Anita M', updatedAt: '2026-12-12T16:00:00Z', version: 'v1.5' },
  { id: '5', title: 'Event Proposal Template', description: 'Reusable template for drafting event proposals with scope, timeline, and budget sections.', type: 'template', category: 'Planning', author: 'Venkatesh G', updatedAt: '2026-12-10T11:00:00Z' },
  { id: '6', title: 'Post-Event Report Template', description: 'Template for compiling post-event analytics, feedback, and financial summary.', type: 'template', category: 'Reporting', author: 'Priya S', updatedAt: '2026-12-08T13:00:00Z' },
  { id: '7', title: 'Inventory Dispatch Checklist', description: 'Pre-dispatch verification steps for inventory items including quantity, condition, and labeling.', type: 'runbook', category: 'Inventory', author: 'Ravi K', updatedAt: '2026-12-05T08:00:00Z', stepCount: 12 },
  { id: '8', title: 'Staff Briefing SOP', description: 'Standard briefing procedure for on-site staff covering roles, timelines, and escalation paths.', type: 'sop', category: 'HR / Staffing', author: 'Anita M', updatedAt: '2026-12-01T10:00:00Z', version: 'v3.0' },
  { id: '9', title: 'Client Handover Template', description: 'Handover document template covering deliverables, pending items, and sign-off checklist.', type: 'template', category: 'Operations', author: 'Venkatesh G', updatedAt: '2026-11-28T15:00:00Z' },
  { id: '10', title: 'Shortage Escalation SOP', description: 'Steps for raising, tracking, and resolving material shortages during event preparation.', type: 'sop', category: 'Procurement', author: 'Ravi K', updatedAt: '2026-11-25T12:00:00Z', version: 'v1.2' },
]

const TABS: { key: Tab; label: string; icon: typeof FileText }[] = [
  { key: 'all', label: 'All Documents', icon: FileText },
  { key: 'runbooks', label: 'Runbooks', icon: BookOpen },
  { key: 'sops', label: 'SOPs', icon: ClipboardList },
  { key: 'templates', label: 'Templates', icon: Layout },
]

const TYPE_BADGE: Record<DocType, { label: string; cls: string }> = {
  runbook: { label: 'Runbook', cls: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  sop: { label: 'SOP', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  template: { label: 'Template', cls: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300' },
}

function initials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

export function DocsPage() {
  const [tab, setTab] = useState<Tab>('all')
  const [search, setSearch] = useState('')

  const filtered = MOCK_DOCS.filter(d => {
    if (tab === 'runbooks' && d.type !== 'runbook') return false
    if (tab === 'sops' && d.type !== 'sop') return false
    if (tab === 'templates' && d.type !== 'template') return false
    if (search) {
      const q = search.toLowerCase()
      return d.title.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)
    }
    return true
  })

  return (
    <>
      <Header title="Docs" subtitle="Shared documents, runbooks, and SOPs for your events" />

      <main className="p-4 md:p-6 space-y-4">
        {/* Tabs + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex gap-1 overflow-x-auto">
            {TABS.map(t => {
              const Icon = t.icon
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors',
                    tab === t.key
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700',
                  )}
                >
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              )
            })}
          </div>

          <div className="relative sm:ml-auto sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search docs…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
            />
          </div>
        </div>

        {/* Document Grid */}
        {filtered.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-slate-500 dark:text-slate-400">No documents found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(doc => {
              const badge = TYPE_BADGE[doc.type]
              return (
                <div
                  key={doc.id}
                  className="group bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 hover:border-brand-300 dark:hover:border-brand-600 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                      {doc.type === 'runbook' && <BookOpen className="w-4.5 h-4.5 text-blue-500" />}
                      {doc.type === 'sop' && <ClipboardList className="w-4.5 h-4.5 text-emerald-500" />}
                      {doc.type === 'template' && <Layout className="w-4.5 h-4.5 text-violet-500" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                        {doc.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-md', badge.cls)}>
                          {badge.label}
                        </span>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">{doc.category}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
                    {doc.description}
                  </p>

                  <div className="flex items-center gap-3 text-[11px] text-slate-400 dark:text-slate-500">
                    <div className="flex items-center gap-1">
                      <div className="w-5 h-5 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 flex items-center justify-center text-[9px] font-bold">
                        {initials(doc.author)}
                      </div>
                      <span>{doc.author.split(' ')[0]}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{timeAgo(doc.updatedAt)}</span>
                    </div>
                    {doc.version && (
                      <span className="ml-auto px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 font-mono text-[10px]">
                        {doc.version}
                      </span>
                    )}
                    {doc.stepCount != null && (
                      <span className="ml-auto text-blue-500 dark:text-blue-400 font-medium">
                        {doc.stepCount} steps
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
