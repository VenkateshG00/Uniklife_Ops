const RESEND_API_URL = 'https://api.resend.com/emails'
const DEFAULT_FROM = 'UniklifeOps <notifications@uniklife-ops.pages.dev>'

export async function sendEmail(opts: {
  to: string
  subject: string
  html: string
  from?: string
}): Promise<{ success: boolean; error?: string }> {
  const apiKey = Deno.env.get('RESEND_API_KEY')
  if (!apiKey) return { success: false, error: 'RESEND_API_KEY not configured' }

  try {
    const res = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: opts.from ?? DEFAULT_FROM,
        to: [opts.to],
        subject: opts.subject,
        html: opts.html,
      }),
    })

    if (!res.ok) {
      const body = await res.text()
      return { success: false, error: `Resend ${res.status}: ${body}` }
    }

    return { success: true }
  } catch (err) {
    return { success: false, error: (err as Error).message }
  }
}

// ── Shared layout ────────────────────────────────────────────────────────────

function layout(body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:32px 16px">
<tr><td align="center">
<table width="100%" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08)">
  <tr><td style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:24px 32px">
    <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:700;letter-spacing:-0.3px">UniklifeOps</h1>
  </td></tr>
  <tr><td style="padding:32px">${body}</td></tr>
  <tr><td style="padding:16px 32px 24px;border-top:1px solid #e2e8f0;text-align:center">
    <p style="margin:0;font-size:12px;color:#94a3b8">UniklifeOps &mdash; Event Operations OS</p>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
}

function button(text: string, url: string): string {
  return `<a href="${url}" style="display:inline-block;margin-top:20px;padding:12px 28px;background:#4f46e5;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600">${text}</a>`
}

// ── Templates ────────────────────────────────────────────────────────────────

export const emailTemplates = {
  taskAssigned(p: { assigneeName: string; taskTitle: string; taskUrl: string; assignerName: string }): string {
    return layout(`
      <h2 style="margin:0 0 8px;font-size:18px;color:#1e293b">You've been assigned a task</h2>
      <p style="margin:0 0 16px;color:#64748b;font-size:14px;line-height:1.5">
        <strong style="color:#334155">${p.assignerName}</strong> assigned you a new task:
      </p>
      <div style="padding:16px;background:#f8fafc;border-radius:8px;border-left:4px solid #4f46e5">
        <p style="margin:0;font-size:16px;font-weight:600;color:#1e293b">${p.taskTitle}</p>
      </div>
      ${button('View Task', p.taskUrl)}
    `)
  },

  deadlineReminder(p: { userName: string; taskTitle: string; taskUrl: string; deadline: string }): string {
    return layout(`
      <h2 style="margin:0 0 8px;font-size:18px;color:#1e293b">Deadline approaching</h2>
      <p style="margin:0 0 16px;color:#64748b;font-size:14px;line-height:1.5">
        Hi ${p.userName}, a task deadline is coming up soon:
      </p>
      <div style="padding:16px;background:#fef3c7;border-radius:8px;border-left:4px solid #f59e0b">
        <p style="margin:0 0 4px;font-size:16px;font-weight:600;color:#1e293b">${p.taskTitle}</p>
        <p style="margin:0;font-size:13px;color:#92400e">Due: ${p.deadline}</p>
      </div>
      ${button('View Task', p.taskUrl)}
    `)
  },

  mentionNotification(p: { userName: string; mentionerName: string; channelName: string; messagePreview: string; inboxUrl: string }): string {
    return layout(`
      <h2 style="margin:0 0 8px;font-size:18px;color:#1e293b">You were mentioned</h2>
      <p style="margin:0 0 16px;color:#64748b;font-size:14px;line-height:1.5">
        Hi ${p.userName}, <strong style="color:#334155">${p.mentionerName}</strong> mentioned you in
        <strong style="color:#334155">#${p.channelName}</strong>:
      </p>
      <div style="padding:16px;background:#f8fafc;border-radius:8px;border-left:4px solid #06b6d4">
        <p style="margin:0;font-size:14px;color:#334155;line-height:1.5;font-style:italic">"${p.messagePreview}"</p>
      </div>
      ${button('Open Inbox', p.inboxUrl)}
    `)
  },

  welcomeEmail(p: { userName: string; orgName: string; loginUrl: string }): string {
    return layout(`
      <h2 style="margin:0 0 8px;font-size:18px;color:#1e293b">Welcome to ${p.orgName}!</h2>
      <p style="margin:0 0 16px;color:#64748b;font-size:14px;line-height:1.5">
        Hi ${p.userName}, your account has been created. You can now log in and start collaborating with your team.
      </p>
      <ul style="margin:0 0 8px;padding:0 0 0 20px;color:#475569;font-size:14px;line-height:2">
        <li>Manage events and tasks</li>
        <li>Collaborate with your team in Inbox</li>
        <li>Track progress with Reports</li>
      </ul>
      ${button('Log In', p.loginUrl)}
    `)
  },
}
