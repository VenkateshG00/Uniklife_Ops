import { Link, useParams } from 'react-router-dom'
import { Loader2, Briefcase } from 'lucide-react'
import { usePublicOrganization, usePublicOpenOpenings } from '../../hooks/usePublicCareers'

/**
 * Fully public, unauthenticated page (no AppLayout/Header/sidebar, same as
 * LoginPage/JoinPage) — listing open job_openings for one org, resolved
 * from its slug via the public_organizations view (037), not the real
 * `organizations` table, which RLS keeps closed to anonymous visitors.
 */
export function CareersPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>()
  const { data: org, isLoading: orgLoading } = usePublicOrganization(orgSlug)
  const { data: openings = [], isLoading: openingsLoading } = usePublicOpenOpenings(org?.id)

  if (orgLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    )
  }

  if (!org) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <p className="text-slate-500">This careers page doesn't exist.</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          {org.logo_url
            ? <img src={org.logo_url} alt="" className="w-12 h-12 rounded-xl object-cover" />
            : <div className="w-12 h-12 rounded-xl bg-brand-600 flex items-center justify-center text-white font-bold">{org.name[0]}</div>}
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">{org.name}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Open positions</p>
          </div>
        </div>

        {openingsLoading && (
          <div className="flex justify-center py-10 text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>
        )}

        {!openingsLoading && openings.length === 0 && (
          <p className="text-sm text-slate-400 py-10 text-center">No open positions right now — check back soon.</p>
        )}

        <ul className="flex flex-col gap-3">
          {openings.map(o => (
            <li key={o.id} className="card p-4 flex items-center gap-3">
              <Briefcase className="w-5 h-5 text-brand-600 shrink-0" aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-800 dark:text-slate-100">{o.title}</p>
                {o.department && <p className="text-sm text-slate-500 dark:text-slate-400">{o.department}</p>}
                {o.description && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{o.description}</p>}
              </div>
              <Link to={`/careers/${orgSlug}/apply/${o.id}`} className="btn btn-primary btn-sm shrink-0">Apply</Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
