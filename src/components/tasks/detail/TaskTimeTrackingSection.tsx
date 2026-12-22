import { useState, useEffect } from 'react'
import { Timer, Play, Square, Plus, X, Trash2 } from 'lucide-react'
import {
  useTaskTimeEntries, useStartTimer, useStopTimer,
  useAddManualTime, useRemoveTimeEntry,
} from '../../../hooks/useTaskTimeEntries'
import { useAuthStore } from '../../../stores/authStore'
import { cn } from '../../../lib/utils'
import { timeAgo } from '../../../lib/utils'
import { DetailSection } from './DetailSection'

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

function LiveTimer({ startedAt }: { startedAt: string }) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const start = new Date(startedAt).getTime()
    const tick = () => setElapsed(Math.floor((Date.now() - start) / 1000))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [startedAt])

  const h = Math.floor(elapsed / 3600)
  const m = Math.floor((elapsed % 3600) / 60)
  const s = elapsed % 60
  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <span className="font-mono text-lg font-bold text-brand-600 dark:text-brand-400 tabular-nums">
      {h > 0 ? `${pad(h)}:` : ''}{pad(m)}:{pad(s)}
    </span>
  )
}

export function TaskTimeTrackingSection({ taskId }: { taskId: string }) {
  const userId = useAuthStore(s => s.user?.id)
  const { data: entries = [], isLoading } = useTaskTimeEntries(taskId)
  const startTimer = useStartTimer()
  const stopTimer = useStopTimer()
  const addManual = useAddManualTime()
  const removeEntry = useRemoveTimeEntry()

  const [showManual, setShowManual] = useState(false)
  const [manualHours, setManualHours] = useState('')
  const [manualMinutes, setManualMinutes] = useState('')
  const [manualDesc, setManualDesc] = useState('')

  const runningEntry = entries.find(e => e.is_running && e.user_id === userId)
  const totalMinutes = entries.reduce((sum, e) => sum + (e.is_running ? 0 : e.duration_minutes), 0)

  const handleManualSubmit = () => {
    const mins = (parseInt(manualHours || '0') * 60) + parseInt(manualMinutes || '0')
    if (mins <= 0) return
    addManual.mutate({
      task_id: taskId,
      duration_minutes: mins,
      description: manualDesc.trim(),
      started_at: new Date().toISOString(),
    })
    setShowManual(false)
    setManualHours('')
    setManualMinutes('')
    setManualDesc('')
  }

  return (
    <DetailSection
      title="Time Tracking"
      icon={Timer}
      meta={totalMinutes > 0 ? (
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Total: {formatDuration(totalMinutes)}
        </span>
      ) : undefined}
      defaultOpen={runningEntry != null || entries.length > 0}
    >
      {/* Timer controls */}
      <div className="flex items-center gap-3 mb-3">
        {runningEntry ? (
          <>
            <LiveTimer startedAt={runningEntry.started_at} />
            <button
              onClick={() => stopTimer.mutate(runningEntry.id)}
              disabled={stopTimer.isPending}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/60 transition-colors"
            >
              <Square className="w-3 h-3 fill-current" /> Stop
            </button>
          </>
        ) : (
          <button
            onClick={() => startTimer.mutate(taskId)}
            disabled={startTimer.isPending}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300 dark:hover:bg-brand-950/60 transition-colors"
          >
            <Play className="w-3 h-3 fill-current" /> Start Timer
          </button>
        )}

        {!showManual && (
          <button
            onClick={() => setShowManual(true)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
          >
            <Plus className="w-3 h-3" /> Manual
          </button>
        )}
      </div>

      {/* Manual entry form */}
      {showManual && (
        <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-3 mb-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Add Time</span>
            <button onClick={() => setShowManual(false)} className="p-0.5 text-slate-400 hover:text-slate-600">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex gap-2">
            <label className="flex-1">
              <span className="text-[11px] text-slate-500 block mb-0.5">Hours</span>
              <input
                type="number"
                min={0}
                value={manualHours}
                onChange={e => setManualHours(e.target.value)}
                className="input text-sm w-full"
                placeholder="0"
              />
            </label>
            <label className="flex-1">
              <span className="text-[11px] text-slate-500 block mb-0.5">Minutes</span>
              <input
                type="number"
                min={0}
                max={59}
                value={manualMinutes}
                onChange={e => setManualMinutes(e.target.value)}
                className="input text-sm w-full"
                placeholder="0"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-[11px] text-slate-500 block mb-0.5">Description (optional)</span>
            <input
              value={manualDesc}
              onChange={e => setManualDesc(e.target.value)}
              className="input text-sm w-full"
              placeholder="What did you work on?"
            />
          </label>
          <button
            onClick={handleManualSubmit}
            disabled={addManual.isPending}
            className="btn btn-primary btn-sm w-full"
          >
            Add Entry
          </button>
        </div>
      )}

      {/* Time entries log */}
      {isLoading && <p className="text-xs text-slate-400 py-2 text-center">Loading…</p>}

      {!isLoading && entries.length === 0 && (
        <p className="text-xs text-slate-400 py-3 text-center">No time logged yet</p>
      )}

      {!isLoading && entries.filter(e => !e.is_running).length > 0 && (
        <div className="space-y-1">
          {entries.filter(e => !e.is_running).map(entry => (
            <div
              key={entry.id}
              className="flex items-center gap-2 group px-2 py-1.5 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/40"
            >
              <span className={cn(
                'text-xs font-bold tabular-nums min-w-[3.5rem]',
                'text-slate-700 dark:text-slate-300',
              )}>
                {formatDuration(entry.duration_minutes)}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate flex-1">
                {entry.profiles?.full_name ?? 'Someone'}
                {entry.description && ` — ${entry.description}`}
              </span>
              <span className="text-[11px] text-slate-400 shrink-0">{timeAgo(entry.created_at)}</span>
              <button
                onClick={() => removeEntry.mutate({ id: entry.id, task_id: taskId })}
                className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-red-500 transition-opacity"
                aria-label="Remove time entry"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </DetailSection>
  )
}
