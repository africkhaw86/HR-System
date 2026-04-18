export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import { calculatePayroll } from '@/lib/payroll'
import type { ClockEvent, Trip, Claim } from '@/lib/supabase/types'
import PayrollClient from '@/components/admin/PayrollClient'

export default async function AdminPayrollPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(new Date()), 'yyyy-MM-dd')

  const [{ data: drivers }, { data: allClocks }, { data: allTrips }, { data: allClaims }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, base_salary, per_trip_rate, bank_name, bank_account').eq('role', 'driver').eq('is_active', true).order('full_name'),
    supabase.from('clock_events').select('*').gte('timestamp', `${monthStart}T00:00:00`).lte('timestamp', `${monthEnd}T23:59:59`),
    supabase.from('trips').select('*').gte('trip_date', monthStart).lte('trip_date', monthEnd),
    supabase.from('claims').select('*').eq('status', 'approved').gte('claim_date', monthStart).lte('claim_date', monthEnd),
  ])

  const payrollRows = (drivers ?? []).map(driver => {
    const driverClocks = ((allClocks ?? []) as ClockEvent[]).filter(e => e.user_id === driver.id)
    const driverTrips = ((allTrips ?? []) as Trip[]).filter(t => t.user_id === driver.id)
    const driverClaims = ((allClaims ?? []) as Claim[]).filter(c => c.user_id === driver.id)

    const result = calculatePayroll(driver.base_salary, driver.per_trip_rate, driverClocks, driverTrips, driverClaims)
    return { driver, result }
  })

  const month = format(new Date(), 'MMMM yyyy')

  return (
    <div className="p-6">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
          {month}
        </p>
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-primary)' }}>
          Payroll
        </h1>
      </div>
      <PayrollClient payrollRows={payrollRows} month={month} />
    </div>
  )
}
