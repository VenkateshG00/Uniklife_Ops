import { useMemo } from 'react'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'



const PRIORITY_COLORS: Record<string, string> = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#f59e0b',
  low: '#94a3b8',
}

interface AnalyticsTabProps {
  readiness: any[]
  issues: any[]
  categories: any[]
}

function ChartCard({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5">
      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">{description}</p>
      {children}
    </div>
  )
}

export function AnalyticsTab({ readiness, issues, categories }: AnalyticsTabProps) {
  const readinessData = useMemo(
    () => readiness.slice(0, 12).map(r => ({
      name: r.event_title?.length > 18 ? r.event_title.slice(0, 16) + '…' : r.event_title,
      readiness: r.readiness_pct,
    })),
    [readiness],
  )

  const issuePriorityData = useMemo(() => {
    const counts: Record<string, number> = { critical: 0, high: 0, medium: 0, low: 0 }
    for (const i of issues) {
      const p = (i.priority ?? 'medium').toLowerCase()
      if (p in counts) counts[p]++
    }
    return Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([name, count]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), count, fill: PRIORITY_COLORS[name] }))
  }, [issues])

  const categoryData = useMemo(
    () => categories.map(c => ({
      name: c.category_name?.length > 14 ? c.category_name.slice(0, 12) + '…' : c.category_name,
      done: c.done,
      issue: c.issue,
      remaining: Math.max(0, c.total - c.done - c.issue),
    })),
    [categories],
  )

  const statusData = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const r of readiness) {
      const done = r.done_items ?? 0
      const total = r.total_items ?? 0
      const issueCount = r.issue_items ?? 0
      counts['completed'] = (counts['completed'] ?? 0) + done
      counts['issues'] = (counts['issues'] ?? 0) + issueCount
      counts['remaining'] = (counts['remaining'] ?? 0) + Math.max(0, total - done - issueCount)
    }
    return Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
        fill: name === 'completed' ? '#10b981' : name === 'issues' ? '#ef4444' : '#64748b',
      }))
  }, [readiness])

  const noData = readiness.length === 0 && issues.length === 0 && categories.length === 0

  if (noData) {
    return (
      <div className="card text-center py-16 text-slate-400">
        <p className="font-semibold text-slate-600 dark:text-slate-400">No data yet</p>
        <p className="text-sm mt-1">Create events and operation plans to see analytics</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {statusData.length > 0 && (
        <ChartCard title="Checklist Item Status" description="Distribution across all events">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={3}
                dataKey="value"
                label={(props: any) => `${props.name ?? ''} ${((props.percent ?? 0) * 100).toFixed(0)}%`}
              >
                {statusData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {readinessData.length > 0 && (
        <ChartCard title="Event Readiness Scores" description="Completion percentage per event">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={readinessData} layout="vertical" margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
              <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => [`${v}%`, 'Readiness']} />
              <Bar dataKey="readiness" fill="#2563eb" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {issuePriorityData.length > 0 && (
        <ChartCard title="Issues by Priority" description="Open issues grouped by severity">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={issuePriorityData} margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {issuePriorityData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {categoryData.length > 0 && (
        <ChartCard title="Category Breakdown" description="Items by category and completion status">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={categoryData} margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="done" stackId="a" fill="#10b981" name="Done" />
              <Bar dataKey="issue" stackId="a" fill="#ef4444" name="Issues" />
              <Bar dataKey="remaining" stackId="a" fill="#94a3b8" name="Remaining" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
    </div>
  )
}
