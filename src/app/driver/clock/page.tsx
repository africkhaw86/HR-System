'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'

interface ClockEvent {
  id: string
  type: 'clock_in' | 'clock_out'
  timestamp: string
  lat: number | null
  lng: number | null
}

export default function ClockPage() {
  const supabase = createClient()
  const [events, setEvents] = useState<ClockEvent[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [now, setNow] = useState(new Date())
  const [userId, setUserId] = useState<string | null>(null)

  // Live clock
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])

  const loadEvents = useCallback(async (uid: string) => {
    const today = format(new Date(), 'yyyy-MM-dd')
    const { data } = await supabase
      .from('clock_events')
      .select('id, type, timestamp, lat, lng')
      .eq('user_id', uid)
      .gte('timestamp', `${today}T00:00:00`)
      .lte('timestamp', `${today}T23:59:59`)
      .order('timestamp')
    setEvents((data ?? []) as ClockEvent[])
  }, [supabase])

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUserId(user.id)
        loadEvents(user.id)
      }
    })
  }, [supabase, loadEvents])

  const lastEvent = events[events.length - 1]
  const isClockedIn = lastEvent?.type === 'clock_in'

  // Calculate hours worked
  let hoursWorked = 0
  const clockIn = events.find(e => e.type === 'clock_in')
  const clockOut = [...events].reverse().find(e => e.type === 'clock_out')
  if (clockIn && clockOut) {
    hoursWorked = (new Date(clockOut.timestamp).getTime() - new Date(clockIn.timestamp).getTime()) / 3_600_000
  } else if (clockIn && isClockedIn) {
    hoursWorked = (now.getTime() - new Date(clockIn.timestamp).getTime()) / 3_600_000
  }

  const OT_THRESHOLD = 9
  const otHours = Math.max(0, hoursWorked - OT_THRESHOLD)

  async function handleClock() {
    if (!userId) return
    setError('')
    setLoading(true)

    let lat: number | null = null
    let lng: number | null = null
    let accuracy: number | null = null

    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 8000 })
      )
      lat = pos.coords.latitude
      lng = pos.coords.longitude
      accuracy = pos.coords.accuracy
    } catch {
      // GPS unavailable — still allow clock in without location
    }

    const type = isClockedIn ? 'clock_out' : 'clock_in'
    const { error } = await supabase.from('clock_events').insert({
      user_id: userId,
      type,
      timestamp: new Date().toISOString(),
      lat,
      lng,
      accuracy,
    })

    if (error) {
      setError(error.message)
    } else {
      await loadEvents(userId)
    }
    setLoading(false)
  }

  return (
    <div className="p-4 flex flex-col min-h-[calc(100vh-9rem)]">
      {/* Live time */}
      <div className="text-center mb-6 pt-2">
        <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
          {format(now, 'EEEE, d MMM')}
        </p>
        <p className="text-6xl font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)' }}>
          {format(now, 'HH:mm')}
          <span className="text-3xl" style={{ color: 'var(--text-muted)' }}>:{format(now, 'ss')}</span>
        </p>
      </div>

      {/* Hours bar */}
      <div className="rounded-xl p-4 mb-6" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
        <div className="flex justify-between items-end mb-2">
          <div>
            <p className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>Hours Today</p>
            <p className="text-3xl font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--accent)' }}>
              {hoursWorked.toFixed(2)}h
            </p>
          </div>
          {otHours > 0 && (
            <div className="text-right">
              <p className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>OT Hours</p>
              <p className="text-2xl font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--warning)' }}>
                +{otHours.toFixed(2)}h
              </p>
            </div>
          )}
        </div>
        {/* Progress bar */}
        <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-surface-2)' }}>
          <div
            className="h-full rounded-full transition-all duration-1000"
            style={{
              width: `${Math.min(100, (hoursWorked / OT_THRESHOLD) * 100)}%`,
              background: otHours > 0 ? 'var(--warning)' : 'var(--accent)'
            }}
          />
        </div>
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          {OT_THRESHOLD - Math.min(OT_THRESHOLD, hoursWorked) > 0
            ? `${(OT_THRESHOLD - hoursWorked).toFixed(1)}h until OT`
            : 'OT threshold reached'}
        </p>
      </div>

      {/* BIG CLOCK BUTTON */}
      <div className="flex-1 flex items-center justify-center mb-6">
        <button
          onClick={handleClock}
          disabled={loading}
          className="w-52 h-52 rounded-full flex flex-col items-center justify-center text-black font-bold transition-all duration-200 disabled:opacity-50"
          style={{
            background: isClockedIn ? 'var(--danger)' : 'var(--accent)',
            boxShadow: isClockedIn
              ? '0 0 40px rgba(239,68,68,0.4), 0 0 80px rgba(239,68,68,0.15)'
              : '0 0 40px rgba(245,158,11,0.4), 0 0 80px rgba(245,158,11,0.15)',
            fontFamily: 'Barlow Condensed, sans-serif',
            fontSize: '1.5rem',
            letterSpacing: '0.1em',
            transform: loading ? 'scale(0.96)' : 'scale(1)',
          }}
        >
          {loading ? (
            <span>...</span>
          ) : (
            <>
              <span className="text-5xl mb-1">{isClockedIn ? '⏹' : '▶'}</span>
              <span>{isClockedIn ? 'CLOCK OUT' : 'CLOCK IN'}</span>
            </>
          )}
        </button>
      </div>

      {error && <p className="text-center text-sm mb-4" style={{ color: 'var(--danger)' }}>{error}</p>}

      {/* Today's log */}
      {events.length > 0 && (
        <div>
          <p className="text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>Today&apos;s Log</p>
          <div className="space-y-2">
            {events.map(e => (
              <div key={e.id} className="flex items-center justify-between rounded-lg px-4 py-3"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full" style={{ background: e.type === 'clock_in' ? 'var(--success)' : 'var(--danger)' }} />
                  <span className="text-sm font-medium" style={{ color: 'var(--text-primary)', textTransform: 'uppercase', fontFamily: 'Barlow Condensed, sans-serif', letterSpacing: '0.05em' }}>
                    {e.type === 'clock_in' ? 'Clock In' : 'Clock Out'}
                  </span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-mono" style={{ color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace' }}>
                    {format(new Date(e.timestamp), 'HH:mm:ss')}
                  </p>
                  {e.lat && (
                    <a
                      href={`https://maps.google.com/?q=${e.lat},${e.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs"
                      style={{ color: 'var(--accent-alt)' }}
                    >
                      📍 GPS
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
