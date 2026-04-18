import { OT_THRESHOLD_HOURS, OT_MULTIPLIER, WORKING_DAYS_DIVISOR, WORKING_HOURS_DIVISOR, ALLOWANCE_CAPS } from './constants'
import type { ClockEvent, Trip, Claim } from './supabase/types'

export interface DailyAttendance {
  date: string
  clockIn: ClockEvent | null
  clockOut: ClockEvent | null
  hoursWorked: number
  otHours: number
}

export interface PayrollResult {
  baseSalary: number
  tripsCount: number
  perTripRate: number
  tripEarnings: number
  totalOtHours: number
  otHourlyRate: number
  otEarnings: number
  mealAllowance: number
  tollAllowance: number
  overnightAllowance: number
  totalPay: number
  dailyAttendance: DailyAttendance[]
}

export function buildDailyAttendance(events: ClockEvent[]): DailyAttendance[] {
  const byDate: Record<string, { ins: ClockEvent[]; outs: ClockEvent[] }> = {}

  for (const e of events) {
    const date = e.timestamp.slice(0, 10)
    if (!byDate[date]) byDate[date] = { ins: [], outs: [] }
    if (e.type === 'clock_in') byDate[date].ins.push(e)
    else byDate[date].outs.push(e)
  }

  return Object.entries(byDate).map(([date, { ins, outs }]) => {
    const clockIn = ins.sort((a, b) => a.timestamp.localeCompare(b.timestamp))[0] ?? null
    const clockOut = outs.sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0] ?? null

    let hoursWorked = 0
    if (clockIn && clockOut) {
      hoursWorked = (new Date(clockOut.timestamp).getTime() - new Date(clockIn.timestamp).getTime()) / 3_600_000
    }

    const otHours = Math.max(0, hoursWorked - OT_THRESHOLD_HOURS)
    return { date, clockIn, clockOut, hoursWorked, otHours }
  })
}

export function calculatePayroll(
  baseSalary: number,
  perTripRate: number,
  clockEvents: ClockEvent[],
  trips: Trip[],
  approvedClaims: Claim[]
): PayrollResult {
  const dailyAttendance = buildDailyAttendance(clockEvents)
  const totalOtHours = dailyAttendance.reduce((sum, d) => sum + d.otHours, 0)
  const otHourlyRate = baseSalary / WORKING_DAYS_DIVISOR / WORKING_HOURS_DIVISOR
  const otEarnings = totalOtHours * otHourlyRate * OT_MULTIPLIER

  const tripsCount = trips.length
  const tripEarnings = tripsCount * perTripRate

  const mealClaims = approvedClaims.filter(c => c.claim_type === 'meal')
  const mealAllowance = mealClaims.reduce((sum, c) => sum + Math.min(c.amount, ALLOWANCE_CAPS.meal), 0)
  const tollAllowance = approvedClaims.filter(c => c.claim_type === 'toll').reduce((sum, c) => sum + c.amount, 0)
  const overnightAllowance = approvedClaims.filter(c => c.claim_type === 'overnight').reduce((sum, c) => sum + Math.min(c.amount, ALLOWANCE_CAPS.overnight), 0)

  const totalPay = baseSalary + tripEarnings + otEarnings + mealAllowance + tollAllowance + overnightAllowance

  return {
    baseSalary,
    tripsCount,
    perTripRate,
    tripEarnings,
    totalOtHours,
    otHourlyRate,
    otEarnings,
    mealAllowance,
    tollAllowance,
    overnightAllowance,
    totalPay,
    dailyAttendance,
  }
}

export function formatRM(amount: number): string {
  return `RM ${amount.toFixed(2)}`
}
