export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import { calculatePayroll, formatRM } from '@/lib/payroll'
import type { ClockEvent, Trip, Claim } from '@/lib/supabase/types'

export default async function PayslipPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(new Date()), 'yyyy-MM-dd')

  const [{ data: profile }, { data: clockEvents }, { data: trips }, { data: claims }] = await Promise.all([
    supabase.from('profiles').select('full_name, base_salary, per_trip_rate').eq('id', user.id).single(),
    supabase.from('clock_events').select('*').eq('user_id', user.id)
      .gte('timestamp', `${monthStart}T00:00:00`).lte('timestamp', `${monthEnd}T23:59:59`),
    supabase.from('trips').select('*').eq('user_id', user.id).gte('trip_date', monthStart).lte('trip_date', monthEnd),
    supabase.from('claims').select('*').eq('user_id', user.id).eq('status', 'approved')
      .gte('claim_date', monthStart).lte('claim_date', monthEnd),
  ])

  const result = calculatePayroll(
    profile?.base_salary ?? 0,
    profile?.per_trip_rate ?? 0,
    (clockEvents ?? []) as ClockEvent[],
    (trips ?? []) as Trip[],
    (claims ?? []) as Claim[]
  )

  const month = format(new Date(), 'MMMM yyyy')

  const rows: { label: string; amount: number; sub?: string; highlight?: boolean }[] = [
    { label: 'Base Salary', amount: result.baseSalary },
    { label: 'Trip Earnings', amount: result.tripEarnings, sub: `${result.tripsCount} trips × RM ${result.perTripRate.toFixed(2)}` },
    { label: 'Overtime Pay', amount: result.otEarnings, sub: `${result.totalOtHours.toFixed(2)}h × RM ${(result.otHourlyRate * 1.5).toFixed(2)}/h` },
    { label: 'Meal Allowance', amount: result.mealAllowance },
    { label: 'Toll Allowance', amount: result.tollAllowance },
    { label: 'Overnight Allowance', amount: result.overnightAllowance },
  ]

  return (
    <div className="p-4 max-w-md mx-auto">
      <div className="pt-2 mb-6">
        <p className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
          {month}
        </p>
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-primary)' }}>
          My Payslip
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>{profile?.full_name} · Estimated (month in progress)</p>
      </div>

      {/* Total */}
      <div className="rounded-xl p-6 mb-4 text-center" style={{ background: 'var(--bg-surface)', border: '1px solid var(--accent)' }}>
        <p className="text-xs uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
          Estimated Take-Home
        </p>
        <p className="text-5xl font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--accent)' }}>
          {formatRM(result.totalPay)}
        </p>
        <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
          Based on approved claims only · OT threshold: 9h/day
        </p>
      </div>

      {/* Breakdown */}
      <div className="rounded-xl overflow-hidden mb-4" style={{ border: '1px solid var(--border)' }}>
        {rows.map((row, i) => (
          <div key={row.label}
            className="flex items-center justify-between px-4 py-3"
            style={{
              borderBottom: i < rows.length - 1 ? '1px solid var(--border)' : 'none',
              background: row.amount === 0 ? 'transparent' : 'var(--bg-surface)',
              opacity: row.amount === 0 ? 0.5 : 1,
            }}>
            <div>
              <p className="text-sm" style={{ color: 'var(--text-primary)' }}>{row.label}</p>
              {row.sub && <p className="text-xs" style={{ color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>{row.sub}</p>}
            </div>
            <p className="text-sm font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: row.amount === 0 ? 'var(--text-muted)' : 'var(--text-primary)' }}>
              {formatRM(row.amount)}
            </p>
          </div>
        ))}
        {/* Total row */}
        <div className="flex items-center justify-between px-4 py-4" style={{ background: 'rgba(245,158,11,0.06)', borderTop: '1px solid var(--accent)' }}>
          <p className="font-bold uppercase tracking-widest text-sm" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--accent)' }}>Total</p>
          <p className="text-xl font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--accent)' }}>
            {formatRM(result.totalPay)}
          </p>
        </div>
      </div>

      {/* Attendance summary */}
      <div className="rounded-xl p-4" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
        <p className="text-xs uppercase tracking-widest mb-3" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
          Attendance This Month
        </p>
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Days Worked', value: result.dailyAttendance.length },
            { label: 'Total Hours', value: `${result.dailyAttendance.reduce((s, d) => s + d.hoursWorked, 0).toFixed(1)}h` },
            { label: 'OT Hours', value: `${result.totalOtHours.toFixed(1)}h` },
          ].map(({ label, value }) => (
            <div key={label} className="text-center">
              <p className="text-xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-primary)' }}>{value}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
