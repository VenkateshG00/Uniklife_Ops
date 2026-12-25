import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { sendEmail, emailTemplates } from '../_shared/email.ts'

const APP_URL = Deno.env.get('APP_URL') ?? 'https://uniklife-ops.pages.dev'
const MAX_EMAILS = 50

Deno.serve(async () => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const admin = createClient(supabaseUrl, serviceKey)

  const now = new Date()
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000)

  // Find tasks with deadlines in the next 24 hours that haven't been reminded
  const { data: tasks, error } = await admin
    .from('event_tasks')
    .select('id, title, deadline, assigned_to_id')
    .not('deadline', 'is', null)
    .not('assigned_to_id', 'is', null)
    .gte('deadline', now.toISOString())
    .lte('deadline', in24h.toISOString())
    .is('deadline_reminded_at', null)
    .in('status', ['pending', 'in_progress'])
    .limit(MAX_EMAILS)

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  if (!tasks || tasks.length === 0) {
    return new Response(JSON.stringify({ sent: 0, message: 'No reminders to send' }), {
      headers: { 'Content-Type': 'application/json' },
    })
  }

  let sent = 0
  const errors: string[] = []

  for (const task of tasks) {
    try {
      // Look up assignee
      const userRes = await admin.auth.admin.getUserById(task.assigned_to_id)
      const email = userRes.data.user?.email
      if (!email) continue

      const { data: profile } = await admin
        .from('profiles')
        .select('full_name')
        .eq('id', task.assigned_to_id)
        .single()

      const deadlineDate = new Date(task.deadline)
      const formattedDeadline = deadlineDate.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })

      const html = emailTemplates.deadlineReminder({
        userName: profile?.full_name ?? 'Team Member',
        taskTitle: task.title,
        taskUrl: `${APP_URL}/tasks`,
        deadline: formattedDeadline,
      })

      const result = await sendEmail({
        to: email,
        subject: `Deadline approaching: ${task.title}`,
        html,
      })

      if (result.success) {
        // Mark as reminded
        await admin
          .from('event_tasks')
          .update({ deadline_reminded_at: now.toISOString() })
          .eq('id', task.id)
        sent++
      } else {
        errors.push(`${task.id}: ${result.error}`)
      }
    } catch (err) {
      errors.push(`${task.id}: ${(err as Error).message}`)
    }
  }

  return new Response(
    JSON.stringify({ sent, total: tasks.length, errors: errors.length ? errors : undefined }),
    { headers: { 'Content-Type': 'application/json' } },
  )
})
