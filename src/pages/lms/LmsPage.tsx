import { useState } from 'react'
import {
  GraduationCap, Award, BookOpen, Library, Play, CheckCircle2, Clock,
  AlertTriangle, Search, FileText, Video, Download, ChevronRight,
} from 'lucide-react'
import { Header } from '../../components/layout/Header'
import { cn } from '../../lib/utils'

type Tab = 'courses' | 'certifications' | 'briefings' | 'library'

const TABS: { key: Tab; label: string; icon: typeof GraduationCap }[] = [
  { key: 'courses', label: 'My Courses', icon: GraduationCap },
  { key: 'certifications', label: 'Certifications', icon: Award },
  { key: 'briefings', label: 'Briefings', icon: FileText },
  { key: 'library', label: 'Library', icon: Library },
]

// --- Mock Data ---

const COURSES = [
  { id: '1', title: 'Event Safety 101', description: 'Fire safety, evacuation procedures, and emergency protocols for live events.', progress: 72, totalLessons: 12, completedLessons: 9, nextLesson: 'Crowd Crush Prevention', duration: '3h 20m', gradient: 'from-red-500 to-orange-500' },
  { id: '2', title: 'AV Equipment Setup', description: 'Sound, lighting, and projection setup for indoor and outdoor venues.', progress: 45, totalLessons: 8, completedLessons: 4, nextLesson: 'Line Array Rigging', duration: '2h 45m', gradient: 'from-blue-500 to-cyan-500' },
  { id: '3', title: 'Crowd Management', description: 'Entry flow, capacity monitoring, and de-escalation techniques.', progress: 100, totalLessons: 10, completedLessons: 10, nextLesson: null, duration: '4h 10m', gradient: 'from-purple-500 to-pink-500' },
  { id: '4', title: 'Vendor Coordination', description: 'Managing vendor deliveries, contracts, and on-site logistics.', progress: 18, totalLessons: 6, completedLessons: 1, nextLesson: 'SLA Tracking & Penalties', duration: '1h 50m', gradient: 'from-emerald-500 to-teal-500' },
  { id: '5', title: 'On-site Power Distribution', description: 'Generator placement, load balancing, and cable management for large venues.', progress: 0, totalLessons: 7, completedLessons: 0, nextLesson: 'Power Requirement Calculations', duration: '2h 15m', gradient: 'from-amber-500 to-yellow-500' },
]

const CERTIFICATIONS = [
  { id: '1', name: 'Fire Safety Marshal', issuer: 'National Fire Safety Council', status: 'active' as const, earned: '2025-08-15', expires: '2027-08-15' },
  { id: '2', name: 'Crowd Management Level 2', issuer: 'Event Safety Alliance', status: 'active' as const, earned: '2026-01-10', expires: '2028-01-10' },
  { id: '3', name: 'First Aid & CPR', issuer: 'Red Cross', status: 'expired' as const, earned: '2024-03-20', expires: '2026-03-20' },
  { id: '4', name: 'Rigging & Lifting Operations', issuer: 'PLASA', status: 'pending' as const, earned: null, expires: null },
  { id: '5', name: 'Food Handling & Hygiene', issuer: 'FSSAI', status: 'active' as const, earned: '2026-06-01', expires: '2028-06-01' },
]

const BRIEFINGS = [
  { id: '1', event: 'Dussehra Mela 2026', date: '2026-10-12', venue: 'Ramlila Ground, Delhi', read: true, sections: 5 },
  { id: '2', event: 'Corporate Awards Night', date: '2026-12-28', venue: 'Taj Palace, Mumbai', read: false, sections: 4 },
  { id: '3', event: 'New Year Countdown', date: '2026-12-31', venue: 'Gachibowli Stadium, Hyderabad', read: false, sections: 6 },
  { id: '4', event: 'Republic Day Parade Setup', date: '2027-01-24', venue: 'Kartavya Path, Delhi', read: false, sections: 8 },
]

type LibCategory = 'guides' | 'sops' | 'videos' | 'templates'
const LIB_CATEGORIES: { key: LibCategory; label: string; icon: typeof FileText }[] = [
  { key: 'guides', label: 'Guides', icon: BookOpen },
  { key: 'sops', label: 'SOPs', icon: FileText },
  { key: 'videos', label: 'Videos', icon: Video },
  { key: 'templates', label: 'Templates', icon: Download },
]

const LIBRARY_ITEMS = [
  { id: '1', title: 'Venue Walkthrough Checklist', category: 'guides' as const, format: 'PDF', size: '1.2 MB', updated: '2026-11-05' },
  { id: '2', title: 'Emergency Evacuation SOP', category: 'sops' as const, format: 'PDF', size: '840 KB', updated: '2026-10-20' },
  { id: '3', title: 'AV Setup Timelapse — 10,000 Pax', category: 'videos' as const, format: 'MP4', size: '245 MB', updated: '2026-09-15' },
  { id: '4', title: 'Vendor Onboarding Template', category: 'templates' as const, format: 'XLSX', size: '320 KB', updated: '2026-11-28' },
  { id: '5', title: 'Barricade & Fencing Layout Guide', category: 'guides' as const, format: 'PDF', size: '2.1 MB', updated: '2026-08-10' },
  { id: '6', title: 'Generator Load Sheet Template', category: 'templates' as const, format: 'XLSX', size: '180 KB', updated: '2026-12-01' },
  { id: '7', title: 'Crowd Flow Simulation — Stadium', category: 'videos' as const, format: 'MP4', size: '180 MB', updated: '2026-07-22' },
  { id: '8', title: 'Wet Weather Contingency SOP', category: 'sops' as const, format: 'PDF', size: '560 KB', updated: '2026-11-15' },
]

const CERT_STATUS_STYLE: Record<string, string> = {
  active: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300',
  expired: 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300',
  pending: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300',
}

export function LmsPage() {
  const [tab, setTab] = useState<Tab>('courses')
  const [libCategory, setLibCategory] = useState<LibCategory | 'all'>('all')
  const [libSearch, setLibSearch] = useState('')

  const filteredLib = LIBRARY_ITEMS.filter(item => {
    if (libCategory !== 'all' && item.category !== libCategory) return false
    if (libSearch && !item.title.toLowerCase().includes(libSearch.toLowerCase())) return false
    return true
  })

  return (
    <>
      <Header title="LMS" subtitle="Crew training, briefings and certifications" />

      <main className="p-4 md:p-6 space-y-6">
        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto pb-1">
          {TABS.map(t => {
            const Icon = t.icon
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors',
                  tab === t.key
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50',
                )}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            )
          })}
        </div>

        {/* My Courses */}
        {tab === 'courses' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {COURSES.map(course => (
              <div
                key={course.id}
                className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className={cn('h-24 bg-gradient-to-br flex items-end p-4', course.gradient)}>
                  <h3 className="text-white font-bold text-base drop-shadow-sm">{course.title}</h3>
                </div>
                <div className="p-4 space-y-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{course.description}</p>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {course.duration}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {course.completedLessons}/{course.totalLessons} lessons
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {course.progress}%
                      </span>
                      {course.progress === 100 && (
                        <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> Complete
                        </span>
                      )}
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          course.progress === 100 ? 'bg-emerald-500' : 'bg-brand-500',
                        )}
                        style={{ width: `${course.progress}%` }}
                      />
                    </div>
                  </div>

                  {course.nextLesson ? (
                    <button className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300 text-xs font-semibold hover:bg-brand-100 dark:hover:bg-brand-950/50 transition-colors">
                      <span className="flex items-center gap-2">
                        <Play className="w-3.5 h-3.5" /> {course.nextLesson}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <div className="flex items-center justify-center gap-2 py-2 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                      <Award className="w-4 h-4" /> Certificate Earned
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Certifications */}
        {tab === 'certifications' && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-slate-700">
              {CERTIFICATIONS.map(cert => (
                <div key={cert.id} className="flex items-center gap-4 px-4 md:px-6 py-4">
                  <div className={cn(
                    'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                    cert.status === 'active' ? 'bg-emerald-100 dark:bg-emerald-900/40' :
                    cert.status === 'expired' ? 'bg-red-100 dark:bg-red-900/40' :
                    'bg-amber-100 dark:bg-amber-900/40',
                  )}>
                    {cert.status === 'active' && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
                    {cert.status === 'expired' && <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />}
                    {cert.status === 'pending' && <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{cert.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{cert.issuer}</p>
                  </div>

                  <div className="hidden sm:block text-right shrink-0">
                    {cert.earned && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Earned {cert.earned}
                      </p>
                    )}
                    {cert.expires && (
                      <p className="text-xs text-slate-400 dark:text-slate-500">
                        Expires {cert.expires}
                      </p>
                    )}
                  </div>

                  <span className={cn('px-2.5 py-1 text-xs font-semibold rounded-full capitalize shrink-0', CERT_STATUS_STYLE[cert.status])}>
                    {cert.status}
                  </span>

                  {cert.status === 'expired' && (
                    <button className="px-3 py-1.5 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors shrink-0">
                      Renew
                    </button>
                  )}
                  {cert.status === 'pending' && (
                    <button className="px-3 py-1.5 text-xs font-semibold text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/30 hover:bg-brand-100 rounded-lg transition-colors shrink-0">
                      Start Exam
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Briefings */}
        {tab === 'briefings' && (
          <div className="space-y-3">
            {BRIEFINGS.map(brief => (
              <div
                key={brief.id}
                className={cn(
                  'bg-white dark:bg-slate-800 rounded-2xl border overflow-hidden flex items-center gap-4 px-4 md:px-6 py-4 hover:shadow-md transition-shadow cursor-pointer',
                  brief.read
                    ? 'border-slate-100 dark:border-slate-700'
                    : 'border-brand-200 dark:border-brand-800 ring-1 ring-brand-100 dark:ring-brand-900/50',
                )}
              >
                <div className={cn(
                  'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                  brief.read
                    ? 'bg-slate-100 dark:bg-slate-700'
                    : 'bg-brand-100 dark:bg-brand-900/40',
                )}>
                  <FileText className={cn(
                    'w-5 h-5',
                    brief.read ? 'text-slate-400' : 'text-brand-600 dark:text-brand-400',
                  )} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{brief.event}</p>
                    {!brief.read && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold bg-brand-600 text-white rounded-md">NEW</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {brief.venue} · {brief.date} · {brief.sections} sections
                  </p>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
            ))}
          </div>
        )}

        {/* Library */}
        {tab === 'library' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search resources…"
                  value={libSearch}
                  onChange={e => setLibSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div className="flex gap-1 overflow-x-auto">
                <button
                  onClick={() => setLibCategory('all')}
                  className={cn(
                    'px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors',
                    libCategory === 'all'
                      ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-800'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50',
                  )}
                >
                  All
                </button>
                {LIB_CATEGORIES.map(cat => {
                  const Icon = cat.icon
                  return (
                    <button
                      key={cat.key}
                      onClick={() => setLibCategory(cat.key)}
                      className={cn(
                        'flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors',
                        libCategory === cat.key
                          ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-800'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50',
                      )}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {cat.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
              {filteredLib.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-8">No resources found</p>
              ) : (
                filteredLib.map(item => {
                  const catMeta = LIB_CATEGORIES.find(c => c.key === item.category)
                  const Icon = catMeta?.icon ?? FileText
                  return (
                    <div key={item.id} className="flex items-center gap-4 px-4 md:px-6 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer">
                      <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{item.title}</p>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          {item.format} · {item.size} · Updated {item.updated}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 shrink-0">
                        {item.format}
                      </span>
                      <Download className="w-4 h-4 text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors shrink-0 cursor-pointer" />
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )}
      </main>
    </>
  )
}
