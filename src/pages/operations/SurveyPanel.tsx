import { useState } from 'react'
import {
  Plus, Trash2, Loader2, ChevronUp,
  ClipboardList, Eye, ToggleLeft, ToggleRight, X,
} from 'lucide-react'
import { cn, formatDate } from '../../lib/utils'
import {
  useSurveys, useCreateSurvey, useUpdateSurvey, useSurveyResponses,
} from '../../hooks/useEventFeatures'
import type { SurveyQuestion, EventSurvey } from '../../types'

const Q_TYPES: { key: SurveyQuestion['type']; label: string }[] = [
  { key: 'text', label: 'Text' },
  { key: 'rating', label: 'Rating (1-5)' },
  { key: 'nps', label: 'NPS (0-10)' },
  { key: 'multiple_choice', label: 'Multiple Choice' },
  { key: 'yes_no', label: 'Yes / No' },
]

function NpsSummary({ responses }: { responses: { nps_score?: number | null }[] }) {
  const scored = responses.filter((r) => r.nps_score != null)
  if (!scored.length) return <p className="text-xs text-slate-400">No NPS data yet</p>
  const promoters = scored.filter((r) => r.nps_score! >= 9).length
  const passives = scored.filter((r) => r.nps_score! >= 7 && r.nps_score! <= 8).length
  const detractors = scored.filter((r) => r.nps_score! <= 6).length
  const nps = Math.round(((promoters - detractors) / scored.length) * 100)

  return (
    <div className="flex items-center gap-4 text-sm">
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
        <span className="text-slate-600 dark:text-slate-300">Promoters {promoters}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
        <span className="text-slate-600 dark:text-slate-300">Passives {passives}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
        <span className="text-slate-600 dark:text-slate-300">Detractors {detractors}</span>
      </div>
      <span className={cn('font-bold text-base', nps >= 0 ? 'text-emerald-600' : 'text-red-600')}>
        NPS: {nps > 0 ? '+' : ''}{nps}
      </span>
    </div>
  )
}

function ResponsesView({ surveyId }: { surveyId: string }) {
  const { data: responses = [], isLoading } = useSurveyResponses(surveyId)

  if (isLoading) return <Loader2 className="w-4 h-4 animate-spin mx-auto my-4" />

  return (
    <div className="space-y-3 mt-3">
      <NpsSummary responses={responses} />
      {responses.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-4">No responses yet</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="text-left px-2 py-2 text-xs font-semibold text-slate-500 uppercase">Name</th>
                <th className="text-left px-2 py-2 text-xs font-semibold text-slate-500 uppercase">Email</th>
                <th className="text-center px-2 py-2 text-xs font-semibold text-slate-500 uppercase">NPS</th>
                <th className="text-right px-2 py-2 text-xs font-semibold text-slate-500 uppercase">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {responses.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="px-2 py-2 text-slate-700 dark:text-slate-300">{r.respondent_name || '—'}</td>
                  <td className="px-2 py-2 text-slate-500">{r.respondent_email || '—'}</td>
                  <td className="px-2 py-2 text-center">
                    {r.nps_score != null ? (
                      <span className={cn(
                        'inline-block w-7 h-7 rounded-full text-xs font-bold leading-7 text-center',
                        r.nps_score >= 9 ? 'bg-emerald-100 text-emerald-700' :
                        r.nps_score >= 7 ? 'bg-amber-100 text-amber-700' :
                        'bg-red-100 text-red-700'
                      )}>
                        {r.nps_score}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-2 py-2 text-right text-slate-500 text-xs">{formatDate(r.submitted_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

interface Props {
  eventId: string
  isAdmin: boolean
}

export function SurveyPanel({ eventId, isAdmin }: Props) {
  const { data: surveys = [], isLoading } = useSurveys(eventId)
  const createSurvey = useCreateSurvey(eventId)
  const updateSurvey = useUpdateSurvey(eventId)

  const [showCreate, setShowCreate] = useState(false)
  const [title, setTitle] = useState('Event Feedback')
  const [questions, setQuestions] = useState<SurveyQuestion[]>([])
  const [viewingId, setViewingId] = useState<string | null>(null)

  // Question builder state
  const [qLabel, setQLabel] = useState('')
  const [qType, setQType] = useState<SurveyQuestion['type']>('text')
  const [qOptions, setQOptions] = useState('')

  const addQuestion = () => {
    if (!qLabel.trim()) return
    const q: SurveyQuestion = {
      id: crypto.randomUUID(),
      type: qType,
      label: qLabel.trim(),
      required: true,
      ...(qType === 'multiple_choice' && qOptions ? { options: qOptions.split(',').map(s => s.trim()).filter(Boolean) } : {}),
    }
    setQuestions((prev) => [...prev, q])
    setQLabel('')
    setQOptions('')
  }

  const handleCreate = () => {
    if (!title.trim() || !questions.length) return
    createSurvey.mutate(
      { title: title.trim(), questions, is_active: false } as Partial<EventSurvey>,
      {
        onSuccess: () => {
          setShowCreate(false)
          setTitle('Event Feedback')
          setQuestions([])
        },
      }
    )
  }

  const toggleActive = (survey: EventSurvey) => {
    updateSurvey.mutate({ id: survey.id, is_active: !survey.is_active })
  }

  if (isLoading) {
    return <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">{surveys.length} survey{surveys.length !== 1 ? 's' : ''}</span>
        {isAdmin && (
          <button onClick={() => setShowCreate(true)} className="btn btn-primary btn-sm">
            <Plus className="w-4 h-4" /> New Survey
          </button>
        )}
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-3 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Create Survey</h3>
            <button onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
          </div>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Survey title"
            className="input w-full text-sm"
          />

          {/* Questions list */}
          {questions.length > 0 && (
            <div className="space-y-1.5">
              {questions.map((q, i) => (
                <div key={q.id} className="flex items-center gap-2 text-sm bg-white dark:bg-slate-700 rounded-lg px-3 py-2">
                  <span className="text-slate-400 text-xs w-5">{i + 1}.</span>
                  <span className="flex-1 text-slate-700 dark:text-slate-200">{q.label}</span>
                  <span className="text-xs text-slate-400 bg-slate-100 dark:bg-slate-600 rounded px-1.5 py-0.5">{q.type}</span>
                  <button onClick={() => setQuestions(qs => qs.filter(x => x.id !== q.id))} className="text-slate-400 hover:text-red-500">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add question */}
          <div className="flex gap-2 flex-wrap">
            <input
              value={qLabel}
              onChange={(e) => setQLabel(e.target.value)}
              placeholder="Question text"
              className="input flex-1 min-w-[200px] text-sm"
            />
            <select value={qType} onChange={(e) => setQType(e.target.value as SurveyQuestion['type'])} className="input w-auto text-sm">
              {Q_TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
            {qType === 'multiple_choice' && (
              <input
                value={qOptions}
                onChange={(e) => setQOptions(e.target.value)}
                placeholder="Options (comma-separated)"
                className="input flex-1 min-w-[200px] text-sm"
              />
            )}
            <button onClick={addQuestion} disabled={!qLabel.trim()} className="btn btn-ghost btn-sm">
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setShowCreate(false)} className="btn btn-ghost btn-sm">Cancel</button>
            <button
              onClick={handleCreate}
              disabled={!title.trim() || !questions.length || createSurvey.isPending}
              className="btn btn-primary btn-sm"
            >
              {createSurvey.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardList className="w-4 h-4" />}
              Create Survey
            </button>
          </div>
        </div>
      )}

      {/* Survey list */}
      {surveys.length === 0 && !showCreate && (
        <div className="text-center py-8">
          <ClipboardList className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500">No surveys created yet</p>
        </div>
      )}

      {surveys.map((s) => (
        <div key={s.id} className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-3">
            <ClipboardList className="w-4 h-4 text-brand-500 shrink-0" />
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{s.title}</h4>
              <p className="text-xs text-slate-500">
                {(s.questions as SurveyQuestion[]).length} question{(s.questions as SurveyQuestion[]).length !== 1 ? 's' : ''}
              </p>
            </div>

            {isAdmin && (
              <button
                onClick={() => toggleActive(s)}
                className={cn('flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full transition',
                  s.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                )}
              >
                {s.is_active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                {s.is_active ? 'Active' : 'Inactive'}
              </button>
            )}

            <button
              onClick={() => setViewingId(viewingId === s.id ? null : s.id)}
              className="btn btn-ghost btn-sm"
            >
              {viewingId === s.id ? <ChevronUp className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              Responses
            </button>
          </div>

          {viewingId === s.id && (
            <div className="px-4 pb-4 border-t border-slate-100 dark:border-slate-700">
              <ResponsesView surveyId={s.id} />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
