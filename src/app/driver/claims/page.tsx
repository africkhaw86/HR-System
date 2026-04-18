export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { format } from 'date-fns'
import { CLAIM_TYPE_LABELS } from '@/lib/constants'

const STATUS_STYLE: Record<string, { color: string; bg: string; label: string }> = {
  pending: { color: 'var(--warning)', bg: 'rgba(249,115,22,0.1)', label: 'Pending' },
  approved: { color: 'var(--success)', bg: 'rgba(34,197,94,0.1)', label: 'Approved' },
  rejected: { color: 'var(--danger)', bg: 'rgba(239,68,68,0.1)', label: 'Rejected' },
}

export default async function ClaimsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: claims } = await supabase
    .from('claims')
    .select('id, claim_type, amount, claim_date, notes, status, rejection_reason')
    .eq('user_id', user.id)
    .order('claim_date', { ascending: false })
    .limit(50)

  const pending = claims?.filter(c => c.status === 'pending').length ?? 0
  const approved = claims?.filter(c => c.status === 'approved').length ?? 0
  const totalApproved = claims?.filter(c => c.status === 'approved').reduce((s, c) => s + Number(c.amount), 0) ?? 0

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-6 pt-2">
        <div>
          <p className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>My Allowances</p>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-primary)' }}>Claims</h1>
        </div>
        <Link href="/driver/claims/new">
          <span className="btn-amber px-4 py-2 rounded-lg text-sm inline-block">+ NEW</span>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 mb-6">
        {[
          { label: 'Pending', value: pending, color: 'var(--warning)' },
          { label: 'Approved', value: approved, color: 'var(--success)' },
          { label: 'Total RM', value: `${totalApproved.toFixed(0)}`, color: 'var(--accent)' },
        ].map(({ label, value, color }) => (
          <div key={label} className="rounded-xl p-3 text-center" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
            <p className="text-xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color }}>{value}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</p>
          </div>
        ))}
      </div>

      {/* Claims list */}
      {!claims?.length ? (
        <div className="text-center py-12" style={{ color: 'var(--text-muted)' }}>
          <p className="text-lg" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>No claims yet</p>
          <p className="text-sm mt-1">Tap + NEW to submit your first claim</p>
        </div>
      ) : (
        <div className="space-y-2">
          {claims.map(claim => {
            const s = STATUS_STYLE[claim.status]
            return (
              <div key={claim.id} className="rounded-xl px-4 py-3" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: s.bg, color: s.color }}>
                        {s.label}
                      </span>
                      <span className="text-xs uppercase" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif', letterSpacing: '0.05em' }}>
                        {CLAIM_TYPE_LABELS[claim.claim_type as keyof typeof CLAIM_TYPE_LABELS]}
                      </span>
                    </div>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{format(new Date(claim.claim_date), 'd MMM yyyy')}</p>
                    {claim.notes && <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{claim.notes}</p>}
                    {claim.rejection_reason && (
                      <p className="text-xs mt-1" style={{ color: 'var(--danger)' }}>Rejected: {claim.rejection_reason}</p>
                    )}
                  </div>
                  <p className="text-base font-bold ml-4" style={{ fontFamily: 'JetBrains Mono, monospace', color: claim.status === 'rejected' ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                    RM {Number(claim.amount).toFixed(2)}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
