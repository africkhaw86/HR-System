export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import Link from 'next/link'

export default async function AdminDashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const today = format(new Date(), 'yyyy-MM-dd')
  const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(new Date()), 'yyyy-MM-dd')

  const [
    { data: allDrivers },
    { data: todayClocks },
    { data: pendingClaims },
    { data: monthClocks },
  ] = await Promise.all([
    supabase.from('profiles').select('id, full_name').eq('role', 'driver').eq('is_active', true),
    supabase.from('clock_events').select('user_id, type, timestamp')
      .gte('timestamp', `${today}T00:00:00`).lte('timestamp', `${today}T23:59:59`),
    supabase.from('claims').select('id, user_id, claim_type, amount, claim_date, profiles(full_name)').eq('status', 'pending').order('created_at', { ascending: false }).limit(10),
    supabase.from('clock_events').select('user_id, type, timestamp')
      .gte('timestamp', `${monthStart}T00:00:00`).lte('timestamp', `${monthEnd}T23:59:59`),
  ])

  // Who's clocked in right now
  const clockStatusByDriver: Record<string, 'in' | 'out'> = {}
  for (const e of todayClocks ?? []) {
    clockStatusByDriver[e.user_id] = e.type === 'clock_in' ? 'in' : 'out'
  }
  const clockedInIds = new Set(Object.entries(clockStatusByDriver).filter(([, s]) => s === 'in').map(([id]) => id))
  const clockedInCount = clockedInIds.size
  const absentCount = (allDrivers?.length ?? 0) - Object.keys(clockStatusByDriver).length

  // Total OT hours this month
  const otByDriver: Record<string, { ins: string[]; outs: string[] }> = {}
  for (const e of monthClocks ?? []) {
    if (!otByDriver[e.user_id]) otByDriver[e.user_id] = { ins: [], outs: [] }
    if (e.type === 'clock_in') otByDriver[e.user_id].ins.push(e.timestamp)
    else otByDriver[e.user_id].outs.push(e.timestamp)
  }
  let totalMonthOt = 0
  for (const { ins, outs } of Object.values(otByDriver)) {
    if (ins.length && outs.length) {
      const clkIn = ins.sort()[0]
      const clkOut = outs.sort().reverse()[0]
      const hrs = (new Date(clkOut).getTime() - new Date(clkIn).getTime()) / 3_600_000
      totalMonthOt += Math.max(0, hrs - 9)
    }
  }

  const driverList = allDrivers ?? []

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
          {format(new Date(), 'EEEE, d MMMM yyyy')}
        </p>
        <h1 className="text-4xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-primary)' }}>
          Operations Dashboard
        </h1>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Clocked In Now', value: clockedInCount, total: driverList.length, color: 'var(--success)', href: '/admin/attendance' },
          { label: 'Not Started Today', value: absentCount, total: null, color: 'var(--text-muted)', href: '/admin/attendance' },
          { label: 'Pending Claims', value: pendingClaims?.length ?? 0, total: null, color: 'var(--warning)', href: '/admin/claims' },
          { label: 'Month OT Hours', value: totalMonthOt.toFixed(1) + 'h', total: null, color: 'var(--accent)', href: '/admin/attendance' },
        ].map(({ label, value, total, color, href }) => (
          <Link key={label} href={href}>
            <div className="rounded-xl p-5 cursor-pointer transition-opacity hover:opacity-80" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
              <p className="text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>{label}</p>
              <div className="flex items-end gap-1">
                <span className="text-4xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color }}>{value}</span>
                {total && <span className="text-lg mb-0.5" style={{ color: 'var(--text-muted)' }}>/ {total}</span>}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Driver status grid */}
      <div className="grid grid-cols-2 gap-6">
        {/* Live roster */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold uppercase tracking-widest" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-secondary)' }}>
              Live Roster — Today
            </h2>
            <Link href="/admin/attendance" className="text-xs" style={{ color: 'var(--accent-alt)' }}>View all →</Link>
          </div>
          <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
            {driverList.slice(0, 10).map((d, i) => {
              const status = clockStatusByDriver[d.id]
              return (
                <div key={d.id} className="flex items-center justify-between px-4 py-3"
                  style={{ borderBottom: i < Math.min(driverList.length, 10) - 1 ? '1px solid var(--border)' : 'none', background: 'var(--bg-surface)' }}>
                  <div className="flex items-center gap-3">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${status === 'in' ? 'status-live' : ''}`}
                      style={{ background: status === 'in' ? 'var(--success)' : status === 'out' ? 'var(--text-muted)' : 'var(--bg-surface-2)' }} />
                    <span className="text-sm" style={{ color: 'var(--text-primary)' }}>{d.full_name}</span>
                  </div>
                  <span className="text-xs uppercase" style={{
                    color: status === 'in' ? 'var(--success)' : status === 'out' ? 'var(--text-muted)' : 'var(--danger)',
                    fontFamily: 'Barlow Condensed, sans-serif', letterSpacing: '0.05em'
                  }}>
                    {status === 'in' ? 'IN' : status === 'out' ? 'Done' : 'Absent'}
                  </span>
                </div>
              )
            })}
            {driverList.length > 10 && (
              <div className="px-4 py-2 text-xs text-center" style={{ color: 'var(--text-muted)', background: 'var(--bg-surface)' }}>
                +{driverList.length - 10} more drivers
              </div>
            )}
          </div>
        </div>

        {/* Pending claims */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold uppercase tracking-widest" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-secondary)' }}>
              Pending Claims
            </h2>
            <Link href="/admin/claims" className="text-xs" style={{ color: 'var(--accent-alt)' }}>Review all →</Link>
          </div>
          <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
            {!pendingClaims?.length ? (
              <div className="px-4 py-8 text-center" style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)' }}>
                <p className="text-sm">No pending claims 🎉</p>
              </div>
            ) : pendingClaims.map((c, i) => {
              const profile = c.profiles as unknown as { full_name: string } | null
              return (
                <div key={c.id} className="flex items-center justify-between px-4 py-3"
                  style={{ borderBottom: i < pendingClaims.length - 1 ? '1px solid var(--border)' : 'none', background: 'var(--bg-surface)' }}>
                  <div>
                    <p className="text-sm" style={{ color: 'var(--text-primary)' }}>{profile?.full_name ?? '—'}</p>
                    <p className="text-xs capitalize" style={{ color: 'var(--text-muted)' }}>
                      {c.claim_type} · {format(new Date(c.claim_date), 'd MMM')}
                    </p>
                  </div>
                  <span className="text-sm font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--warning)' }}>
                    RM {Number(c.amount).toFixed(2)}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
