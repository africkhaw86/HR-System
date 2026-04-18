export const OT_THRESHOLD_HOURS = 9
export const OT_MULTIPLIER = 1.5
export const WORKING_DAYS_DIVISOR = 26
export const WORKING_HOURS_DIVISOR = 8

export const ALLOWANCE_CAPS = {
  meal: 20,
  toll: Infinity,
  overnight: 80,
} as const

export const CLAIM_TYPE_LABELS = {
  meal: 'Meal',
  toll: 'Toll',
  overnight: 'Overnight',
} as const

export const STATUS_COLORS = {
  pending: 'text-warning',
  approved: 'text-success',
  rejected: 'text-danger',
} as const
