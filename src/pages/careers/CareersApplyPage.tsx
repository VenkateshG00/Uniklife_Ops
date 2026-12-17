import { useId, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Loader2, CheckCircle, ArrowLeft } from 'lucide-react'
import { usePublicOrganization, usePublicOpenOpening, useSubmitApplication } from '../../hooks/usePublicCareers'

export function CareersApplyPage() {
  const uid = useId()
  const { orgSlug, openingId } = useParams<{ orgSlug: string; openingId: string }>()
  const { data: org, isLoading: orgLoading } = usePublicOrganization(orgSlug)
  const { data: opening, isLoading: openingLoading } = usePublicOpenOpening(openingId)
  const submit = useSubmitApplication()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [done, setDone] = useState(false)

  const isLoading = orgLoading || openingLoading

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!org || !opening || !fullName.trim()) return
    submit.mutate(
      {
        organization_id: org.id,
        opening_id: opening.id,
        full_name: fullName.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        resumeFile: resumeFile ?? undefined,
      },
      { onSuccess: () => setDone(true) }
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    )
  }

  if (!org || !opening) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 text-center">
        <p className="text-slate-500">This position isn't open for applications right now.</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-4 md:p-8">
      <div className="max-w-md mx-auto">
        <Link to={`/careers/${orgSlug}`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to {org.name}'s openings
        </Link>

        <div className="card p-6">
          {done ? (
            <div className="text-center py-6">
              <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-3" />
              <p className="font-semibold text-slate-800 dark:text-slate-100 mb-1">Application submitted</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Thanks for applying to {opening.title} at {org.name} — the team will be in touch.
              </p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-4">
              <div>
                <h1 className="font-bold text-lg text-slate-900 dark:text-slate-100">{opening.title}</h1>
                {opening.department && <p className="text-sm text-slate-500 dark:text-slate-400">{opening.department}</p>}
              </div>

              <div>
                <label htmlFor={`${uid}-name`} className="block text-xs font-medium text-slate-500 mb-1">Full name</label>
                <input id={`${uid}-name`} required value={fullName} onChange={e => setFullName(e.target.value)} className="input" />
              </div>
              <div>
                <label htmlFor={`${uid}-email`} className="block text-xs font-medium text-slate-500 mb-1">Email</label>
                <input id={`${uid}-email`} type="email" value={email} onChange={e => setEmail(e.target.value)} className="input" />
              </div>
              <div>
                <label htmlFor={`${uid}-phone`} className="block text-xs font-medium text-slate-500 mb-1">Phone (optional)</label>
                <input id={`${uid}-phone`} value={phone} onChange={e => setPhone(e.target.value)} className="input" />
              </div>
              <div>
                <label htmlFor={`${uid}-resume`} className="block text-xs font-medium text-slate-500 mb-1">Resume (optional)</label>
                <input
                  id={`${uid}-resume`}
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={e => setResumeFile(e.target.files?.[0] ?? null)}
                  className="input"
                />
              </div>

              <button type="submit" disabled={submit.isPending} className="btn btn-primary">
                {submit.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                Submit application
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
