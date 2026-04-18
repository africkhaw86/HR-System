export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, parseISO } from 'date-fns'
import { buildDailyAttendance } from '@/lib/payroll'
import type { ClockEvent } from '@/lib/supabase/types'

export default async function AttendancePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const monthStart = startOfMonth(new Date())
  const monthEnd = endOfMonth(new Date())

  const [{ data: drivers }, { data: clockEvents }] = await Promise.all([
    supabase.from('profiles').select('id, full_name').eq('role', 'driver').eq('is_active', true).order('full_name'),
    supabase.from('clock_events').select('*')
      .gte('timestamp', `${format(monthStart, 'yyyy-MM-dd')}T00:00:00`)
      .lte('timestamp', `${format(monthEnd, 'yyyy-MM-dd')}T23:59:59`),
  ])

  const today = format(new Date(), 'yyyy-MM-dd')
  const days = eachDayOfInterval({ start: monthStart, end: new Date() })

  // Group clock events by driver
  const eventsByDriver: Record<string, ClockEvent[]> = {}
  for (const e of (clockEvents ?? []) as ClockEvent[]) {
    if (!eventsByDriver[e.user_id]) eventsByDriver[e.user_id] = []
    eventsByDriver[e.user_id].push(e)
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
          {format(new Date(), 'MMMM yyyy')}
        </p>
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-primary)' }}>
          Attendance
        </h1>
      </div>

      {/* Scrollable table */}
      <div className="overflow-auto rounded-xl" style={{ border: '1px solid var(--border)' }}>
        <table className="min-w-full text-xs">
          <thead>
            <tr style={{ background: 'var(--bg-surface-2)', borderBottom: '1px solid var(--border)' }}>
              <th className="text-left px-4 py-3 font-semibold uppercase tracking-widest sticky left-0 z-10"
                style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif', background: 'var(--bg-surface-2)', minWidth: 160 }}>
                Driver
              </th>
              <th className="px-3 py-3 font-semibold uppercase tracking-widest text-center"
                style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
                Days
              </th>
              <th className="px-3 py-3 font-semibold uppercase tracking-widest text-center"
                style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
                Total Hrs
              </th>
              <th className="px-3 py-3 font-semibold uppercase tracking-widest text-center"
                style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
                OT Hrs
              </th>
              {days.map(day => (
                <th key={format(day, 'yyyy-MM-dd')}
                  className="px-2 py-3 text-center font-semibold"
                  style={{
                    color: format(day, 'yyyy-MM-dd') === today ? 'var(--accent)' : 'var(--text-muted)',
                    fontFamily: 'Barlow Condensed, sans-serif',
                    minWidth: 36,
                  }}>
                  {format(day, 'd')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(drivers ?? []).map((driver, di) => {
              const events = eventsByDriver[driver.id] ?? []
              const attendance = buildDailyAttendance(events)
              const attendanceByDate: Record<string, typeof attendance[0]> = {}
              for (const a of attendance) attendanceByDate[a.date] = a

              const totalHrs = attendance.reduce((s, d) => s + d.hoursWorked, 0)
              const totalOt = attendance.reduce((s, d) => s + d.otHours, 0)

              return (
                <tr key={driver.id} style={{ borderBottom: di < (drivers?.length ?? 0) - 1 ? '1px solid var(--border)' : 'none', background: 'var(--bg-surface)' }}>
                  <td className="px-4 py-3 font-medium sticky left-0 z-10"
                    style={{ color: 'var(--text-primary)', background: 'var(--bg-surface)', minWidth: 160 }}>
                    {driver.full_name}
                  </td>
                  <td className="px-3 py-3 text-center font-mono" style={{ color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace' }}>
                    {attendance.length}
                  </td>
                  <td className="px-3 py-3 text-center font-mono" style={{ color: 'var(--accent)', fontFamily: 'JetBrains Mono, monospace' }}>
                    {totalHrs.toFixed(1)}
                  </td>
                  <td className="px-3 py-3 text-center font-mono" style={{ color: totalOt > 0 ? 'var(--warning)' : 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>
                    {totalOt.toFixed(1)}
                  </td>
                  {days.map(day => {
                    const dateStr = format(day, 'yyyy-MM-dd')
                    const att = attendanceByDate[dateStr]
                    const isToday = dateStr === today

                    let bg = 'transparent'
                    let title = 'Absent'
                    if (att?.clockIn && att?.clockOut) {
                      bg = att.otHours > 0 ? 'rgba(249,115,22,0.3)' : 'rgba(34,197,94,0.25)'
                      title = `${att.hoursWorked.toFixed(1)}h${att.otHours > 0 ? ` (+${att.otHours.toFixed(1)}h OT)` : ''}`
                    } else if (att?.clockIn) {
                      bg = 'rgba(245,158,11,0.2)'
                      title = 'Clocked in (no out)'
                    }

                    return (
                      <td key={dateStr} className="px-1 py-3 text-center">
                        <div
                          className="w-6 h-6 rounded mx-auto flex items-center justify-center text-xs cursor-default"
                          style={{ background: bg, border: isToday ? '1px solid var(--accent)' : 'none' }}
                          title={`${driver.full_name} · ${format(day, 'd MMM')}: ${title}`}
                        >
                          {att?.clockIn && att?.clockOut ? (
                            <span style={{ color: att.otHours > 0 ? 'var(--warning)' : 'var(--success)', fontSize: '0.6rem', fontFamily: 'JetBrains Mono, monospace' }}>
                              {att.hoursWorked.toFixed(0)}
                            </span>
                          ) : att?.clockIn ? (
                            <span style={{ color: 'var(--accent)', fontSize: '0.6rem' }}>→</span>
                          ) : null}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 mt-4 text-xs" style={{ color: 'var(--text-muted)' }}>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ background: 'rgba(34,197,94,0.25)', border: '1px solid rgba(34,197,94,0.3)' }} />
          Normal (≤9h)
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ background: 'rgba(249,115,22,0.3)', border: '1px solid rgba(249,115,22,0.3)' }} />
          OT (&gt;9h)
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ background: 'rgba(245,158,11,0.2)' }} />
          In (no clock out)
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ background: 'transparent', border: '1px solid var(--border)' }} />
          Absent
        </div>
      </div>
    </div>
  )
}
