import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../stores/authStore'
import { executeDueRecurringTasks } from '../services/taskRecurrenceExecutor'
import toast from 'react-hot-toast'

const CHECK_INTERVAL_MS = 15 * 60_000 // 15 minutes

export function useRecurrenceExecutor() {
  const orgId = useAuthStore(s => s.profile?.organization_id)
  const userId = useAuthStore(s => s.user?.id)
  const qc = useQueryClient()
  const ran = useRef(false)

  useEffect(() => {
    if (!orgId || !userId) return
    if (ran.current) return
    ran.current = true

    const run = async () => {
      try {
        const count = await executeDueRecurringTasks(orgId, userId)
        if (count > 0) {
          toast.success(`${count} recurring task${count > 1 ? 's' : ''} generated`)
          qc.invalidateQueries({ queryKey: ['tasks'] })
          qc.invalidateQueries({ queryKey: ['repeated-templates'] })
          qc.invalidateQueries({ queryKey: ['repeated-runs'] })
        }
      } catch {
        // silent on startup
      }
    }

    run()

    const timer = setInterval(() => {
      ran.current = false
      run()
    }, CHECK_INTERVAL_MS)

    return () => clearInterval(timer)
  }, [orgId, userId, qc])
}
