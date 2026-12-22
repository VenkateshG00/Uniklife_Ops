import { useState } from 'react'
import {
  HelpCircle, Mail, Phone, MessageCircle, ChevronDown,
  Clock, CheckCircle2, AlertCircle, ExternalLink,
} from 'lucide-react'
import { Header } from '../../components/layout/Header'
import { cn } from '../../lib/utils'

type Tab = 'help' | 'contact' | 'tickets'

interface FaqItem { q: string; a: string }
interface FaqSection { title: string; items: FaqItem[] }

const FAQ_SECTIONS: FaqSection[] = [
  {
    title: 'Event Setup',
    items: [
      { q: 'How do I create a new event?', a: 'Navigate to Events from the sidebar, click "New Event", fill in the event details including name, dates, venue, and category, then click Create. Your event will appear in the events list and on the calendar.' },
      { q: 'Can I duplicate an existing event?', a: 'Yes — open the event you want to duplicate, click the three-dot menu in the top right, and select "Duplicate". This copies all settings, checklists, and budget templates.' },
      { q: 'How do I set up an operation plan?', a: 'Go to Operations → New Plan. Select the event, assign a phase (Planning, Preparation, Dispatch, Event Day, Post Event), and add checklist items. The readiness percentage updates automatically as items are completed.' },
    ],
  },
  {
    title: 'Task Management',
    items: [
      { q: 'How do I assign a task to someone?', a: 'Open the task detail panel by clicking on any task, then use the Assignee chip to search and select a team member. They will receive a notification automatically.' },
      { q: 'Can I set recurring tasks?', a: 'Yes — go to Tasks → Repeated Tasks and create a recurring template. Set the frequency (daily, weekly, monthly, yearly) and the system will automatically generate tasks on schedule.' },
      { q: 'How does the board view work?', a: 'The board view organizes tasks into columns by status, priority, stage, or assignee. Drag and drop cards between columns to update their status. Use Alt+Arrow keys for keyboard navigation.' },
      { q: 'How do I track time on a task?', a: 'Open any task and click the timer icon to start tracking. You can also add manual time entries. All time logs are visible in the task detail panel under Time Tracking.' },
    ],
  },
  {
    title: 'Team & Permissions',
    items: [
      { q: 'What roles are available?', a: 'UniklifeOps has five roles: Super Admin (full access), Event Manager (events + operations), Office Staff (office prep + inventory), Onsite Staff (field checklists + scanner), and Procurement Staff (shortages + vendors).' },
      { q: 'How do I invite team members?', a: 'Go to Staff from the sidebar, click "Invite", enter their email and select a role. They will receive a join link. Alternatively, share your organization\'s join link from Settings.' },
      { q: 'Can I restrict access to specific events?', a: 'Role-based access controls which modules each user can see. Event-level permissions are enforced through RLS policies — users only see data belonging to their organization.' },
    ],
  },
  {
    title: 'Billing & Subscription',
    items: [
      { q: 'How does billing work?', a: 'UniklifeOps uses a per-organization subscription model. Visit Settings → Billing to view your current plan, usage, and manage payment methods.' },
      { q: 'Can I export my data?', a: 'Yes — most list views support CSV export via the menu. Task lists, reports, and attendee data can all be exported. Go to Tasks → Import/Export for bulk operations.' },
      { q: 'Is there a free trial?', a: 'New organizations get a 14-day free trial with full access to all features. No credit card required to start.' },
    ],
  },
  {
    title: 'Mobile App',
    items: [
      { q: 'Is there a mobile app?', a: 'UniklifeOps is a Progressive Web App (PWA). On mobile, open the app in your browser and tap "Add to Home Screen" for a native app-like experience with offline support.' },
      { q: 'Does it work offline?', a: 'Yes — basic task creation and updates are queued offline and synced when you reconnect. The offline queue drains automatically and shows a notification when complete.' },
      { q: 'Can I scan QR codes on mobile?', a: 'Yes — use the QR Scanner from the sidebar. It works with your device camera to scan attendee badges, inventory items, and event check-in codes.' },
    ],
  },
]

const CONTACT_CARDS = [
  { icon: Mail, title: 'Email Support', detail: 'support@uniklife.com', sub: 'Response within 24 hours', color: 'text-blue-500' },
  { icon: Phone, title: 'Phone Support', detail: '+91 98765 43210', sub: 'Mon–Fri, 9 AM – 6 PM IST', color: 'text-green-500' },
  { icon: MessageCircle, title: 'Live Chat', detail: 'Available in-app', sub: 'Business hours only', color: 'text-purple-500' },
  { icon: ExternalLink, title: 'Documentation', detail: 'docs.uniklife.com', sub: 'Guides, API docs & tutorials', color: 'text-amber-500' },
]

type TicketStatus = 'open' | 'pending' | 'resolved'

interface Ticket {
  id: string; subject: string; status: TicketStatus
  priority: 'low' | 'medium' | 'high'; created: string
}

const MOCK_TICKETS: Ticket[] = [
  { id: 'TKT-1042', subject: 'CSV import failing for large files', status: 'open', priority: 'high', created: '2026-12-20' },
  { id: 'TKT-1038', subject: 'Calendar not showing recurring events', status: 'pending', priority: 'medium', created: '2026-12-18' },
  { id: 'TKT-1035', subject: 'Need help setting up vendor categories', status: 'resolved', priority: 'low', created: '2026-12-15' },
  { id: 'TKT-1030', subject: 'Push notifications not working on Android', status: 'open', priority: 'medium', created: '2026-12-14' },
  { id: 'TKT-1025', subject: 'Budget approval workflow question', status: 'resolved', priority: 'low', created: '2026-12-10' },
]

const STATUS_STYLE: Record<TicketStatus, string> = {
  open: 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300',
  pending: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300',
  resolved: 'bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300',
}

const STATUS_ICON: Record<TicketStatus, typeof Clock> = {
  open: AlertCircle,
  pending: Clock,
  resolved: CheckCircle2,
}

const PRIORITY_DOT: Record<string, string> = {
  high: 'bg-red-500',
  medium: 'bg-amber-400',
  low: 'bg-slate-300 dark:bg-slate-600',
}

function FaqAccordion({ section }: { section: FaqSection }) {
  const [openIdx, setOpenIdx] = useState<number | null>(null)

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
      <h3 className="px-5 py-3 text-sm font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-700">
        {section.title}
      </h3>
      <div className="divide-y divide-slate-50 dark:divide-slate-700/50">
        {section.items.map((item, i) => (
          <div key={i}>
            <button
              onClick={() => setOpenIdx(openIdx === i ? null : i)}
              className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
            >
              <span className="text-sm text-slate-700 dark:text-slate-300 font-medium">{item.q}</span>
              <ChevronDown className={cn(
                'w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200',
                openIdx === i && 'rotate-180',
              )} />
            </button>
            {openIdx === i && (
              <div className="px-5 pb-4 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                {item.a}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export function SupportPage() {
  const [tab, setTab] = useState<Tab>('help')

  const tabs: { key: Tab; label: string }[] = [
    { key: 'help', label: 'Help Center' },
    { key: 'contact', label: 'Contact' },
    { key: 'tickets', label: 'Tickets' },
  ]

  return (
    <>
      <Header title="Support" subtitle="Help articles, contact options, and support tickets" />

      <main className="p-4 md:p-6 space-y-4">
        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                'px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors',
                tab === t.key
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Help Center */}
        {tab === 'help' && (
          <div className="space-y-4">
            <div className="bg-brand-50 dark:bg-brand-950/30 rounded-2xl p-6 text-center">
              <HelpCircle className="w-10 h-10 text-brand-500 mx-auto mb-3" />
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-1">How can we help?</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">Browse frequently asked questions below</p>
            </div>
            {FAQ_SECTIONS.map(s => (
              <FaqAccordion key={s.title} section={s} />
            ))}
          </div>
        )}

        {/* Contact */}
        {tab === 'contact' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {CONTACT_CARDS.map(c => {
              const Icon = c.icon
              return (
                <div key={c.title} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5">
                  <Icon className={cn('w-8 h-8 mb-3', c.color)} />
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">{c.title}</h3>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mt-1">{c.detail}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{c.sub}</p>
                </div>
              )
            })}
          </div>
        )}

        {/* Tickets */}
        {tab === 'tickets' && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">Your Tickets</span>
              <span className="text-xs text-slate-400">{MOCK_TICKETS.length} tickets</span>
            </div>
            <div className="divide-y divide-slate-50 dark:divide-slate-700/50">
              {MOCK_TICKETS.map(t => {
                const SIcon = STATUS_ICON[t.status]
                return (
                  <div key={t.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                    <SIcon className={cn('w-4 h-4 shrink-0', STATUS_STYLE[t.status].split(' ').find(c => c.startsWith('text-')))} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-slate-400">{t.id}</span>
                        <span className={cn('w-2 h-2 rounded-full shrink-0', PRIORITY_DOT[t.priority])} />
                      </div>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">{t.subject}</p>
                    </div>
                    <span className={cn('text-xs font-semibold px-2.5 py-1 rounded-full capitalize', STATUS_STYLE[t.status])}>
                      {t.status}
                    </span>
                    <span className="text-xs text-slate-400 hidden sm:block">{t.created}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </main>
    </>
  )
}
