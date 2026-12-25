import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { sendEmail, emailTemplates } from '../_shared/email.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

const APP_URL = Deno.env.get('APP_URL') ?? 'https://uniklife-ops.pages.dev'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const admin = createClient(supabaseUrl, serviceKey)

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }

  const { action } = body

  // ── welcome: no user auth, validated by internal secret ────────────────────

  if (action === 'welcome') {
    const secret = req.headers.get('x-internal-secret')
    const expected = Deno.env.get('INTERNAL_FUNCTION_SECRET')
    if (!expected || secret !== expected) return json({ error: 'Forbidden' }, 403)

    const { user_email, user_name, org_name } = body as Record<string, string>
    if (!user_email || !user_name) return json({ error: 'user_email and user_name required' }, 400)

    const html = emailTemplates.welcomeEmail({
      userName: user_name,
      orgName: org_name ?? 'UniklifeOps',
      loginUrl: `${APP_URL}/login`,
    })

    const result = await sendEmail({
      to: user_email,
      subject: `Welcome to ${org_name ?? 'UniklifeOps'}!`,
      html,
    })

    return json(result, result.success ? 200 : 500)
  }

  // ── Authenticated actions ──────────────────────────────────────────────────

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return json({ error: 'Unauthorized' }, 401)

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: { user }, error: userErr } = await userClient.auth.getUser()
  if (userErr || !user) return json({ error: 'Unauthorized' }, 401)

  // ── task_assigned ──────────────────────────────────────────────────────────

  if (action === 'task_assigned') {
    const { task_id, assignee_id } = body as Record<string, string>
    if (!task_id || !assignee_id) return json({ error: 'task_id and assignee_id required' }, 400)

    const [assigneeRes, taskRes, assignerRes] = await Promise.all([
      admin.from('profiles').select('full_name').eq('id', assignee_id).single(),
      admin.from('event_tasks').select('title').eq('id', task_id).single(),
      admin.from('profiles').select('full_name').eq('id', user.id).single(),
    ])

    const assigneeEmail = (await admin.auth.admin.getUserById(assignee_id)).data.user?.email
    if (!assigneeEmail) return json({ error: 'Assignee email not found' }, 404)

    const html = emailTemplates.taskAssigned({
      assigneeName: assigneeRes.data?.full_name ?? 'Team Member',
      taskTitle: taskRes.data?.title ?? 'Untitled Task',
      taskUrl: `${APP_URL}/tasks`,
      assignerName: assignerRes.data?.full_name ?? 'A team member',
    })

    const result = await sendEmail({
      to: assigneeEmail,
      subject: `Task assigned: ${taskRes.data?.title ?? 'New Task'}`,
      html,
    })

    return json(result, result.success ? 200 : 500)
  }

  // ── mention ────────────────────────────────────────────────────────────────

  if (action === 'mention') {
    const { mentioned_user_id, channel_name, message_preview } = body as Record<string, string>
    if (!mentioned_user_id) return json({ error: 'mentioned_user_id required' }, 400)

    const mentionedEmail = (await admin.auth.admin.getUserById(mentioned_user_id)).data.user?.email
    if (!mentionedEmail) return json({ error: 'User email not found' }, 404)

    const [mentionedRes, mentionerRes] = await Promise.all([
      admin.from('profiles').select('full_name').eq('id', mentioned_user_id).single(),
      admin.from('profiles').select('full_name').eq('id', user.id).single(),
    ])

    const html = emailTemplates.mentionNotification({
      userName: mentionedRes.data?.full_name ?? 'Team Member',
      mentionerName: mentionerRes.data?.full_name ?? 'Someone',
      channelName: channel_name ?? 'general',
      messagePreview: message_preview ?? '',
      inboxUrl: `${APP_URL}/inbox`,
    })

    const result = await sendEmail({
      to: mentionedEmail,
      subject: `${mentionerRes.data?.full_name ?? 'Someone'} mentioned you in #${channel_name ?? 'channel'}`,
      html,
    })

    return json(result, result.success ? 200 : 500)
  }

  return json({ error: 'Unknown action' }, 400)
})
