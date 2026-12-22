import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { drain, remove } from '../lib/offlineQueue'
import { useUiStore } from '../stores/uiStore'
import toast from 'react-hot-toast'

export function useOfflineSync() {
  const isOnline = useUiStore(s => s.isOnline)
  const setPending = useUiStore(s => s.setPendingSyncCount)
  const qc = useQueryClient()
  const syncing = useRef(false)

  useEffect(() => {
    if (!isOnline || syncing.current) return

    const sync = async () => {
      syncing.current = true
      const queued = await drain()
      if (queued.length === 0) { syncing.current = false; return }

      setPending(queued.length)
      let synced = 0

      for (const m of queued) {
        try {
          const table = (supabase as any).from(m.table)
          if (m.action === 'insert') {
            await table.insert(m.payload)
          } else if (m.action === 'update') {
            const { id, ...rest } = m.payload
            await table.update(rest).eq('id', id)
          } else if (m.action === 'delete') {
            await table.delete().eq('id', m.payload.id)
          }
          await remove(m.id)
          synced++
          setPending(queued.length - synced)
        } catch (err) {
          console.error('[offline-sync] Failed to replay mutation:', err)
        }
      }

      if (synced > 0) {
        toast.success(`Synced ${synced} offline change${synced > 1 ? 's' : ''}`)
        qc.invalidateQueries()
      }
      setPending(0)
      syncing.current = false
    }

    sync()
  }, [isOnline, qc, setPending])
}
