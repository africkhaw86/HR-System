'use client'

import type { PayrollResult } from '@/lib/payroll'

interface PayrollRow {
  driver: { id: string; full_name: string; base_salary: number; per_trip_rate: number; bank_name: string | null; bank_account: string | null }
  result: PayrollResult
}

export default function PayrollClient({ payrollRows, month }: { payrollRows: PayrollRow[]; month: string }) {
  const grandTotal = payrollRows.reduce((s, r) => s + r.result.totalPay, 0)

  function exportCSV() {
    const headers = ['Name', 'Bank', 'Account', 'Base Salary', 'Trips', 'Trip Earnings', 'OT Hours', 'OT Pay', 'Meal', 'Toll', 'Overnight', 'TOTAL']
    const rows = payrollRows.map(({ driver, result }) => [
      driver.full_name,
      driver.bank_name ?? '',
      driver.bank_account ?? '',
      result.baseSalary.toFixed(2),
      result.tripsCount,
      result.tripEarnings.toFixed(2),
      result.totalOtHours.toFixed(2),
      result.otEarnings.toFixed(2),
      result.mealAllowance.toFixed(2),
      result.tollAllowance.toFixed(2),
      result.overnightAllowance.toFixed(2),
      result.totalPay.toFixed(2),
    ])

    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `FleetOps_Payroll_${month.replace(' ', '_')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      {/* Grand total + export */}
      <div className="flex items-center justify-between mb-6 p-5 rounded-xl" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
        <div>
          <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
            Total Payroll — {month}
          </p>
          <p className="text-5xl font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--accent)' }}>
            RM {grandTotal.toFixed(2)}
          </p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>{payrollRows.length} active drivers</p>
        </div>
        <button onClick={exportCSV} className="btn-amber px-6 py-3 rounded-lg text-sm flex items-center gap-2">
          ↓ EXPORT CSV
        </button>
      </div>

      {/* Per-driver breakdown table */}
      <div className="overflow-auto rounded-xl" style={{ border: '1px solid var(--border)' }}>
        <table className="min-w-full text-sm">
          <thead>
            <tr style={{ background: 'var(--bg-surface-2)', borderBottom: '1px solid var(--border)' }}>
              {[
                { label: 'Driver', align: 'left' },
                { label: 'Base', align: 'right' },
                { label: 'Trips', align: 'right' },
                { label: 'Trip Pay', align: 'right' },
                { label: 'OT hrs', align: 'right' },
                { label: 'OT Pay', align: 'right' },
                { label: 'Meal', align: 'right' },
                { label: 'Toll', align: 'right' },
                { label: 'O/N', align: 'right' },
                { label: 'TOTAL', align: 'right' },
              ].map(({ label, align }) => (
                <th key={label} className={`px-4 py-3 text-xs font-semibold uppercase tracking-widest text-${align}`}
                  style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {payrollRows.map(({ driver, result }, i) => (
              <tr key={driver.id}
                style={{ borderBottom: i < payrollRows.length - 1 ? '1px solid var(--border)' : 'none', background: 'var(--bg-surface)' }}>
                <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)', minWidth: 160 }}>
                  {driver.full_name}
                </td>
                <MonoCell value={`RM ${result.baseSalary.toFixed(2)}`} />
                <MonoCell value={result.tripsCount.toString()} dim={result.tripsCount === 0} />
                <MonoCell value={`RM ${result.tripEarnings.toFixed(2)}`} dim={result.tripEarnings === 0} color={result.tripEarnings > 0 ? 'var(--text-secondary)' : undefined} />
                <MonoCell value={result.totalOtHours.toFixed(2)} dim={result.totalOtHours === 0} color={result.totalOtHours > 0 ? 'var(--warning)' : undefined} />
                <MonoCell value={`RM ${result.otEarnings.toFixed(2)}`} dim={result.otEarnings === 0} color={result.otEarnings > 0 ? 'var(--warning)' : undefined} />
                <MonoCell value={`RM ${result.mealAllowance.toFixed(2)}`} dim={result.mealAllowance === 0} />
                <MonoCell value={`RM ${result.tollAllowance.toFixed(2)}`} dim={result.tollAllowance === 0} />
                <MonoCell value={`RM ${result.overnightAllowance.toFixed(2)}`} dim={result.overnightAllowance === 0} />
                <td className="px-4 py-3 text-right font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--accent)', minWidth: 120 }}>
                  RM {result.totalPay.toFixed(2)}
                </td>
              </tr>
            ))}
            {/* Grand total row */}
            <tr style={{ background: 'rgba(245,158,11,0.05)', borderTop: '1px solid var(--accent)' }}>
              <td className="px-4 py-4 font-bold uppercase tracking-widest text-xs" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--accent)' }}>
                GRAND TOTAL
              </td>
              <td colSpan={8} />
              <td className="px-4 py-4 text-right font-bold text-xl" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--accent)' }}>
                RM {grandTotal.toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Footnote */}
      <p className="text-xs mt-3" style={{ color: 'var(--text-muted)' }}>
        * OT calculated at 1.5× rate after 9 hours/day (Malaysian Employment Act). Only approved claims included. Month in progress — figures may change.
      </p>
    </>
  )
}

function MonoCell({ value, dim, color }: { value: string; dim?: boolean; color?: string }) {
  return (
    <td className="px-4 py-3 text-right" style={{
      fontFamily: 'JetBrains Mono, monospace',
      fontSize: '0.8rem',
      color: dim ? 'var(--text-muted)' : (color ?? 'var(--text-secondary)'),
    }}>
      {value}
    </td>
  )
}
