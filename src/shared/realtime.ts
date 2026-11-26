import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { bookingsKey } from './bookings'
import { slotsKey } from './slots'
import { useSupabase } from './supabase'
import { timeOffKey } from './timeOff'

const DEBOUNCE_MS = 300

export function useAgendaRealtime() {
  const supabase = useSupabase()
  const queryClient = useQueryClient()

  useEffect(() => {
    const pending = new Set<'bookings' | 'time_off'>()
    let timer: ReturnType<typeof setTimeout> | undefined
    let subscribedBefore = false

    const flush = () => {
      timer = undefined
      if (pending.has('bookings')) void queryClient.invalidateQueries({ queryKey: bookingsKey })
      if (pending.has('time_off')) void queryClient.invalidateQueries({ queryKey: timeOffKey })
      void queryClient.invalidateQueries({ queryKey: slotsKey })
      pending.clear()
    }
    const schedule = (table: 'bookings' | 'time_off') => {
      pending.add(table)
      timer ??= setTimeout(flush, DEBOUNCE_MS)
    }

    const channel = supabase
      .channel(`barber-agenda-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => schedule('bookings'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'time_off' }, () => schedule('time_off'))
      .subscribe((status) => {
        if (status !== 'SUBSCRIBED') return
        // changes made while the connection was down are not replayed
        if (subscribedBefore) {
          schedule('bookings')
          schedule('time_off')
        }
        subscribedBefore = true
      })

    return () => {
      clearTimeout(timer)
      void supabase.removeChannel(channel)
    }
  }, [supabase, queryClient])
}
