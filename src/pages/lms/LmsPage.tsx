import { useState, useMemo } from 'react'
import {
  GraduationCap, Award, BookOpen, Library, Play, CheckCircle2, Clock,
  AlertTriangle, Search, FileText, Video, Download, ChevronRight, Plus,
} from 'lucide-react'
import { Header } from '../../components/layout/Header'
import { cn } from '../../lib/utils'
import { TableSkeleton } from '../../components/ui/Skeleton'
import { ExportButton } from '../../components/ExportButton'
import type { ExportColumn } from '../../lib/export'
import { useCourses, useMyEnrollments, useMyCertifications, useEnrollInCourse, useCreateCourse } from '../../hooks/useLms'
import { useRole } from '../../hooks/useRole'
import toast from 'react-hot-toast'

type Tab = 'courses' | 'certifications' | 'briefings' | 'library'

const TABS: { key: Tab; label: string; icon: typeof GraduationCap }[] = [
  { key: 'courses', label: 'My Courses', icon: GraduationCap },
  { key: 'certifications', label: 'Certifications', icon: Award },
  { key: 'briefings', label: 'Briefings', icon: FileText },
  { key: 'library', label: 'Library', icon: Library },
]

const GRADIENTS = [
  'from-red-500 to-orange-500',
  'from-blue-500 to-cyan-500',
  'from-purple-500 to-pink-500',
  'from-emerald-500 to-teal-500',
  'from-amber-500 to-yellow-500',
  'from-indigo-500 to-violet-500',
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
  revoked: 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300',
  pending: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300',
}

export function LmsPage() {
  const [tab, setTab] = useState<Tab>('courses')
  const [libCategory, setLibCategory] = useState<LibCategory | 'all'>('all')
  const [libSearch, setLibSearch] = useState('')
  const [showAddCourse, setShowAddCourse] = useState(false)
  const [newCourse, setNewCourse] = useState({ title: '', description: '', category: '', duration_hours: 0 })

  const { isAdmin } = useRole()
  const admin = isAdmin()

  const { data: courses = [], isLoading: loadingCourses } = useCourses()
  const { data: enrollments = [], isLoading: loadingEnrollments } = useMyEnrollments()
  const { data: certifications = [], isLoading: loadingCerts } = useMyCertifications()
  const enrollMut = useEnrollInCourse()
  const createCourseMut = useCreateCourse()

  const enrolledCourseIds = new Set((enrollments as any[]).map((e: any) => e.course_id))

  const certColumns: ExportColumn[] = useMemo(() => [
    { key: 'title', label: 'Certification' },
    { key: 'courses.title', label: 'Course' },
    { key: 'status', label: 'Status' },
    { key: 'issued_at', label: 'Issued' },
    { key: 'expires_at', label: 'Expires' },
  ], [])

  const courseColumns: ExportColumn[] = useMemo(() => [
    { key: 'title', label: 'Course' },
    { key: 'description', label: 'Description' },
    { key: 'category', label: 'Category' },
    { key: 'duration_hours', label: 'Duration (hrs)' },
  ], [])

  const filteredLib = LIBRARY_ITEMS.filter(item => {
    if (libCategory !== 'all' && item.category !== libCategory) return false
    if (libSearch && !item.title.toLowerCase().includes(libSearch.toLowerCase())) return false
    return true
  })

  const handleCreateCourse = () => {
    if (!newCourse.title.trim()) { toast.error('Title is required'); return }
    createCourseMut.mutate(
      { title: newCourse.title, description: newCourse.description, category: newCourse.category, duration_hours: newCourse.duration_hours || undefined },
      { onSuccess: () => { setShowAddCourse(false); setNewCourse({ title: '', description: '', category: '', duration_hours: 0 }) } },
    )
  }

  return (
    <>
      <Header title="LMS" subtitle="Crew training, briefings and certifications" />

      <main className="p-4 md:p-6 space-y-6">
        {/* Tabs */}
        <div className="flex items-center gap-2">
          <div className="flex gap-1 overflow-x-auto pb-1 flex-1" role="tablist" aria-label="LMS sections">
            {TABS.map(t => {
              const Icon = t.icon
              return (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500',
                    tab === t.key
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50',
                  )}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  {t.label}
                </button>
              )
            })}
          </div>
          {admin && tab === 'library' && (
            <button onClick={() => setShowAddCourse(true)} className="btn-primary flex items-center gap-2 text-sm shrink-0">
              <Plus className="w-4 h-4" /> Add Course
            </button>
          )}
        </div>

        {/* Export buttons */}
        {tab === 'certifications' && (certifications as unknown[]).length > 0 && (
          <div className="flex justify-end">
            <ExportButton data={certifications} columns={certColumns} filename="certifications" />
          </div>
        )}
        {tab === 'courses' && (enrollments as unknown[]).length > 0 && (
          <div className="flex justify-end">
            <ExportButton data={courses} columns={courseColumns} filename="courses" />
          </div>
        )}

        {/* Add Course Modal */}
        {showAddCourse && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">New Course</h3>
            <input placeholder="Course title" aria-label="Course title" value={newCourse.title} onChange={e => setNewCourse(c => ({ ...c, title: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500" />
            <input placeholder="Description" aria-label="Course description" value={newCourse.description} onChange={e => setNewCourse(c => ({ ...c, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500" />
            <div className="flex gap-3">
              <input placeholder="Category" aria-label="Course category" value={newCourse.category} onChange={e => setNewCourse(c => ({ ...c, category: e.target.value }))}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500" />
              <input type="number" placeholder="Hours" aria-label="Duration in hours" value={newCourse.duration_hours || ''} onChange={e => setNewCourse(c => ({ ...c, duration_hours: Number(e.target.value) }))}
                className="w-24 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500" />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowAddCourse(false)} className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl">Cancel</button>
              <button onClick={handleCreateCourse} disabled={createCourseMut.isPending} className="btn-primary text-sm">
                {createCourseMut.isPending ? 'Creating…' : 'Create Course'}
              </button>
            </div>
          </div>
        )}

        {/* My Courses — real enrollments */}
        {tab === 'courses' && (
          loadingEnrollments ? <TableSkeleton rows={4} /> :
          (enrollments as any[]).length === 0 ? (
            <div className="text-center py-16">
              <GraduationCap className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
              <p className="text-sm text-slate-500 dark:text-slate-400">No courses enrolled yet</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Browse the Library tab to find courses</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {(enrollments as any[]).map((enrollment: any, idx: number) => {
                const course = enrollment.courses
                const progress = enrollment.progress_pct ?? 0
                return (
                  <div key={enrollment.id} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden hover:shadow-md transition-shadow">
                    <div className={cn('h-24 bg-gradient-to-br flex items-end p-4', GRADIENTS[idx % GRADIENTS.length])}>
                      <h3 className="text-white font-bold text-base drop-shadow-sm">{course?.title ?? 'Untitled Course'}</h3>
                    </div>
                    <div className="p-4 space-y-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{course?.description ?? ''}</p>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {course?.duration_hours ? `${course.duration_hours}h` : '—'}
                        </span>
                        <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-bold capitalize',
                          enrollment.status === 'completed' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300' :
                          enrollment.status === 'in_progress' ? 'bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300' :
                          'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
                        )}>
                          {enrollment.status}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{progress}%</span>
                          {progress >= 100 && (
                            <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                              <CheckCircle2 className="w-3 h-3" /> Complete
                            </span>
                          )}
                        </div>
                        <div className="h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                          <div className={cn('h-full rounded-full transition-all', progress >= 100 ? 'bg-emerald-500' : 'bg-brand-500')} style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                      {progress < 100 ? (
                        <button className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300 text-xs font-semibold hover:bg-brand-100 dark:hover:bg-brand-950/50 transition-colors">
                          <Play className="w-3.5 h-3.5" /> Continue Learning
                        </button>
                      ) : (
                        <div className="flex items-center justify-center gap-2 py-2 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                          <Award className="w-4 h-4" /> Certificate Earned
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )
        )}

        {/* Certifications — real data */}
        {tab === 'certifications' && (
          loadingCerts ? <TableSkeleton rows={4} /> :
          (certifications as any[]).length === 0 ? (
            <div className="text-center py-16">
              <Award className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
              <p className="text-sm text-slate-500 dark:text-slate-400">No certifications yet</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Complete courses to earn certifications</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
              <div className="divide-y divide-slate-100 dark:divide-slate-700">
                {(certifications as any[]).map((cert: any) => (
                  <div key={cert.id} className="flex items-center gap-4 px-4 md:px-6 py-4">
                    <div className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                      cert.status === 'active' ? 'bg-emerald-100 dark:bg-emerald-900/40' :
                      cert.status === 'expired' || cert.status === 'revoked' ? 'bg-red-100 dark:bg-red-900/40' :
                      'bg-amber-100 dark:bg-amber-900/40',
                    )}>
                      {cert.status === 'active' && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
                      {(cert.status === 'expired' || cert.status === 'revoked') && <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{cert.title}</p>
                      {cert.courses?.title && <p className="text-xs text-slate-500 dark:text-slate-400">{cert.courses.title}</p>}
                    </div>
                    <div className="hidden sm:block text-right shrink-0">
                      {cert.issued_at && <p className="text-xs text-slate-500 dark:text-slate-400">Issued {new Date(cert.issued_at).toLocaleDateString()}</p>}
                      {cert.expires_at && <p className="text-xs text-slate-400 dark:text-slate-500">Expires {new Date(cert.expires_at).toLocaleDateString()}</p>}
                    </div>
                    <span className={cn('px-2.5 py-1 text-xs font-semibold rounded-full capitalize shrink-0', CERT_STATUS_STYLE[cert.status] ?? CERT_STATUS_STYLE.pending)}>
                      {cert.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        )}

        {/* Briefings — still mock */}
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
                  brief.read ? 'bg-slate-100 dark:bg-slate-700' : 'bg-brand-100 dark:bg-brand-900/40',
                )}>
                  <FileText className={cn('w-5 h-5', brief.read ? 'text-slate-400' : 'text-brand-600 dark:text-brand-400')} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{brief.event}</p>
                    {!brief.read && <span className="px-1.5 py-0.5 text-[10px] font-bold bg-brand-600 text-white rounded-md">NEW</span>}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{brief.venue} · {brief.date} · {brief.sections} sections</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
            ))}
          </div>
        )}

        {/* Library — all courses as catalog + static resources */}
        {tab === 'library' && (
          <div className="space-y-6">
            {/* Course catalog */}
            {loadingCourses ? <TableSkeleton rows={4} /> : (courses as any[]).length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3">Available Courses</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {(courses as any[]).map((course: any, idx: number) => (
                    <div key={course.id} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4 space-y-2">
                      <div className={cn('h-3 w-16 rounded-full bg-gradient-to-r', GRADIENTS[idx % GRADIENTS.length])} />
                      <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{course.title}</h4>
                      {course.description && <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{course.description}</p>}
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">{course.duration_hours ? `${course.duration_hours}h` : '—'} {course.category && `· ${course.category}`}</span>
                        {enrolledCourseIds.has(course.id) ? (
                          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Enrolled</span>
                        ) : (
                          <button
                            onClick={() => enrollMut.mutate(course.id)}
                            disabled={enrollMut.isPending}
                            className="px-3 py-1 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors"
                          >
                            Enroll
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Static resources */}
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3">Resources</h3>
              <div className="flex flex-col sm:flex-row gap-3 mb-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
                  <input
                    type="text"
                    placeholder="Search resources…"
                    aria-label="Search resources"
                    value={libSearch}
                    onChange={e => setLibSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div className="flex gap-1 overflow-x-auto">
                  <button onClick={() => setLibCategory('all')} className={cn('px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors', libCategory === 'all' ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-800' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50')}>All</button>
                  {LIB_CATEGORIES.map(cat => {
                    const Icon = cat.icon
                    return (
                      <button key={cat.key} onClick={() => setLibCategory(cat.key)} className={cn('flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors', libCategory === cat.key ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-800' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/50')}>
                        <Icon className="w-3.5 h-3.5" />{cat.label}
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
                {filteredLib.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-8">No resources found</p>
                ) : filteredLib.map(item => {
                  const catMeta = LIB_CATEGORIES.find(c => c.key === item.category)
                  const Icon = catMeta?.icon ?? FileText
                  return (
                    <div key={item.id} className="flex items-center gap-4 px-4 md:px-6 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors cursor-pointer">
                      <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{item.title}</p>
                        <p className="text-xs text-slate-400 dark:text-slate-500">{item.format} · {item.size} · Updated {item.updated}</p>
                      </div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 shrink-0">{item.format}</span>
                      <button aria-label={`Download ${item.title}`} className="focus:outline-none focus:ring-2 focus:ring-brand-500 rounded">
                        <Download className="w-4 h-4 text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors shrink-0 cursor-pointer" aria-hidden="true" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  )
}
