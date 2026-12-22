import { format } from 'date-fns'

interface PrintableTask {
  title: string
  status: string
  priority: string
  assignee: string
  deadline: string
  event: string
}

export function printTaskList(tasks: PrintableTask[], title: string) {
  const rows = tasks.map(t => `
    <tr>
      <td>${esc(t.title)}</td>
      <td><span class="badge ${statusClass(t.status)}">${esc(t.status)}</span></td>
      <td><span class="badge ${priorityClass(t.priority)}">${esc(t.priority)}</span></td>
      <td>${esc(t.assignee)}</td>
      <td>${esc(t.deadline)}</td>
      <td>${esc(t.event)}</td>
    </tr>`).join('')

  const html = `<!DOCTYPE html>
<html><head>
<title>${esc(title)} — ${format(new Date(), 'dd MMM yyyy')}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif; padding: 24px; color: #1e293b; font-size: 12px; }
  h1 { font-size: 18px; margin-bottom: 4px; }
  .meta { color: #64748b; margin-bottom: 16px; font-size: 11px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; padding: 8px 10px; border-bottom: 2px solid #e2e8f0; }
  td { padding: 8px 10px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
  tr:nth-child(even) td { background: #f8fafc; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 600; }
  .s-pending { background: #fef3c7; color: #92400e; }
  .s-in_progress { background: #dbeafe; color: #1e40af; }
  .s-completed { background: #dcfce7; color: #166534; }
  .s-overdue { background: #fee2e2; color: #991b1b; }
  .s-blocked { background: #fecaca; color: #991b1b; }
  .s-cancelled { background: #f1f5f9; color: #64748b; }
  .p-critical { background: #fee2e2; color: #991b1b; }
  .p-high { background: #ffedd5; color: #9a3412; }
  .p-medium { background: #fef9c3; color: #854d0e; }
  .p-low { background: #f1f5f9; color: #475569; }
  @media print { body { padding: 12px; } @page { margin: 12mm; } }
</style>
</head><body>
<h1>${esc(title)}</h1>
<p class="meta">Generated ${format(new Date(), 'dd MMM yyyy, h:mm a')} · ${tasks.length} tasks</p>
<table>
  <thead><tr><th>Task</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Deadline</th><th>Event</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
</body></html>`

  const win = window.open('', '_blank')
  if (!win) return
  win.document.write(html)
  win.document.close()
  win.focus()
  setTimeout(() => win.print(), 300)
}

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function statusClass(s: string) { return `s-${s.toLowerCase().replace(/\s+/g, '_')}` }
function priorityClass(p: string) { return `p-${p.toLowerCase()}` }
