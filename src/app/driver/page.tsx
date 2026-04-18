export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { format, startOfMonth, endOfMonth } from 'date-fns'

export default async function DriverHome() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const today = format(new Date(), 'yyyy-MM-dd')
  const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(new Date()), 'yyyy-MM-dd')

  const [{ data: profile }, { data: todayClocks }, { data: monthTrips }, { data: pendingClaims }] = await Promise.all([
    supabase.from('profiles').select('full_name, base_salary, per_trip_rate').eq('id', user.id).single(),
    supabase.from('clock_events').select('*').eq('user_id', user.id).gte('timestamp', `${today}T00:00:00`).lte('timestamp', `${today}T23:59:59`).order('timestamp'),
    supabase.from('trips').select('id').eq('user_id', user.id).gte('trip_date', monthStart).lte('trip_date', monthEnd),
    supabase.from('claims').select('id').eq('user_id', user.id).eq('status', 'pending'),
  ])

  const lastClock = todayClocks?.[todayClocks.length - 1]
  const isClockedIn = lastClock?.type === 'clock_in'

  let hoursToday = 0
  if (todayClocks && todayClocks.length >= 2) {
    const clkIn = todayClocks.find(e => e.type === 'clock_in')
    const clkOut = [...todayClocks].reverse().find(e => e.type === 'clock_out')
    if (clkIn && clkOut) {
      hoursToday = (new Date(clkOut.timestamp).getTime() - new Date(clkIn.timestamp).getTime()) / 3_600_000
    }
  } else if (isClockedIn && lastClock) {
    hoursToday = (Date.now() - new Date(lastClock.timestamp).getTime()) / 3_600_000
  }

  const tripCount = monthTrips?.length ?? 0
  const tripEarnings = tripCount * (profile?.per_trip_rate ?? 0)

  return (
    <div className="p-4 stagger">
      {/* Date header */}
      <div className="mb-6 pt-2">
        <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
          {format(new Date(), 'EEEE, d MMMM yyyy')}
        </p>
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-primary)' }}>
          Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 18 ? 'Afternoon' : 'Evening'},{' '}
          <span style={{ color: 'var(--accent)' }}>{profile?.full_name?.split(' ')[0]}</span>
        </h1>
      </div>

      {/* Status card */}
      <Link href="/driver/clock">
        <div className="rounded-xl p-5 mb-4 flex items-center justify-between cursor-pointer transition-opacity hover:opacity-90"
          style={{ background: isClockedIn ? 'rgba(34,197,94,0.08)' : 'var(--bg-surface)', border: `1px solid ${isClockedIn ? 'rgba(34,197,94,0.3)' : 'var(--border)'}` }}>
          <div>
            <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>Status Today</p>
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${isClockedIn ? 'status-live' : ''}`} style={{ background: isClockedIn ? 'var(--success)' : 'var(--text-muted)' }} />
              <span className="text-xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: isClockedIn ? 'var(--success)' : 'var(--text-muted)' }}>
                {isClockedIn ? 'CLOCKED IN' : lastClock?.type === 'clock_out' ? 'CLOCKED OUT' : 'NOT STARTED'}
              </span>
            </div>
            {lastClock && (
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                {lastClock.type === 'clock_in' ? 'Since' : 'At'} {format(new Date(lastClock.timestamp), 'h:mm a')}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>Hours</p>
            <p className="text-3xl font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--accent)' }}>
              {hoursToday.toFixed(1)}h
            </p>
          </div>
        </div>
      </Link>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <StatCard label="Trips This Month" value={tripCount.toString()} sub={`RM ${tripEarnings.toFixed(2)}`} accent />
        <StatCard label="Pending Claims" value={(pendingClaims?.length ?? 0).toString()} sub="awaiting approval" />
      </div>

      {/* Quick actions */}
      <h2 className="text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>Quick Actions</h2>
      <div className="grid grid-cols-1 gap-3">
        <Link href="/driver/clock">
          <div className="btn-amber w-full py-4 rounded-xl text-center text-base cursor-pointer">
            {isClockedIn ? '⏹ CLOCK OUT' : '▶ CLOCK IN'}
          </div>
        </Link>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/driver/trips">
            <div className="py-3 rounded-xl text-center text-sm cursor-pointer transition-opacity hover:opacity-80"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)', fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              + LOG TRIP
            </div>
          </Link>
          <Link href="/driver/claims/new">
            <div className="py-3 rounded-xl text-center text-sm cursor-pointer transition-opacity hover:opacity-80"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)', fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              + CLAIM
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <div className="rounded-xl p-4" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
      <p className="text-xs uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>{label}</p>
      <p className="text-3xl font-bold mb-1" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: accent ? 'var(--accent)' : 'var(--text-primary)' }}>
        {value}
      </p>
      <p className="text-xs" style={{ color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>{sub}</p>
    </div>
  )
}
