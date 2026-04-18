'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import { CLAIM_TYPE_LABELS } from '@/lib/constants'

type ClaimStatus = 'pending' | 'approved' | 'rejected'

interface Claim {
  id: string
  claim_type: string
  amount: number
  claim_date: string
  notes: string | null
  status: ClaimStatus
  rejection_reason: string | null
  profiles: { full_name: string; phone: string } | null
}

const TYPE_ICONS: Record<string, string> = { meal: '🍱', toll: '🛣️', overnight: '🏨' }

export default function ClaimsInbox({ initialClaims, adminId }: { initialClaims: Claim[]; adminId: string }) {
  const supabase = createClient()
  const [claims, setClaims] = useState<Claim[]>(initialClaims)
  const [filter, setFilter] = useState<ClaimStatus | 'all'>('pending')
  const [rejecting, setRejecting] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [loading, setLoading] = useState<string | null>(null)

  const filtered = filter === 'all' ? claims : claims.filter(c => c.status === filter)

  async function approve(id: string) {
    setLoading(id)
    const { error } = await supabase.from('claims').update({
      status: 'approved',
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
    }).eq('id', id)
    if (!error) setClaims(prev => prev.map(c => c.id === id ? { ...c, status: 'approved' } : c))
    setLoading(null)
  }

  async function reject(id: string) {
    if (!rejectReason.trim()) return
    setLoading(id)
    const { error } = await supabase.from('claims').update({
      status: 'rejected',
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
      rejection_reason: rejectReason.trim(),
    }).eq('id', id)
    if (!error) {
      setClaims(prev => prev.map(c => c.id === id ? { ...c, status: 'rejected', rejection_reason: rejectReason } : c))
      setRejecting(null)
      setRejectReason('')
    }
    setLoading(null)
  }

  async function approveAll() {
    const pendingIds = filtered.filter(c => c.status === 'pending').map(c => c.id)
    for (const id of pendingIds) await approve(id)
  }

  const counts = { pending: claims.filter(c => c.status === 'pending').length, approved: claims.filter(c => c.status === 'approved').length, rejected: claims.filter(c => c.status === 'rejected').length }

  return (
    <>
      {/* Filter tabs + bulk action */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-2">
          {(['all', 'pending', 'approved', 'rejected'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className="px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-widest transition-all"
              style={{
                background: filter === f ? 'var(--accent)' : 'var(--bg-surface)',
                color: filter === f ? '#000' : 'var(--text-muted)',
                border: '1px solid var(--border)',
                fontFamily: 'Barlow Condensed, sans-serif',
              }}>
              {f === 'all' ? 'All' : `${f} (${counts[f]})`}
            </button>
          ))}
        </div>
        {counts.pending > 0 && filter === 'pending' && (
          <button onClick={approveAll} className="px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-widest"
            style={{ background: 'rgba(34,197,94,0.1)', color: 'var(--success)', border: '1px solid rgba(34,197,94,0.3)', fontFamily: 'Barlow Condensed, sans-serif' }}>
            ✓ Approve All ({counts.pending})
          </button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
        {!filtered.length ? (
          <div className="py-12 text-center" style={{ background: 'var(--bg-surface)', color: 'var(--text-muted)' }}>
            No {filter === 'all' ? '' : filter} claims
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'var(--bg-surface-2)', borderBottom: '1px solid var(--border)' }}>
                {['Driver', 'Type', 'Amount', 'Date', 'Notes', 'Status', 'Action'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-widest"
                    style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((claim, i) => (
                <tr key={claim.id} style={{ borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none', background: 'var(--bg-surface)' }}>
                  <td className="px-4 py-3" style={{ color: 'var(--text-primary)' }}>
                    {claim.profiles?.full_name ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1.5">
                      <span>{TYPE_ICONS[claim.claim_type] ?? ''}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {CLAIM_TYPE_LABELS[claim.claim_type as keyof typeof CLAIM_TYPE_LABELS] ?? claim.claim_type}
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)' }}>
                    RM {Number(claim.amount).toFixed(2)}
                  </td>
                  <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                    {format(new Date(claim.claim_date), 'd MMM yyyy')}
                  </td>
                  <td className="px-4 py-3 max-w-xs" style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                    {claim.notes ?? '—'}
                    {claim.rejection_reason && <span style={{ color: 'var(--danger)' }}> · {claim.rejection_reason}</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 rounded-full text-xs font-semibold" style={{
                      background: claim.status === 'approved' ? 'rgba(34,197,94,0.1)' : claim.status === 'rejected' ? 'rgba(239,68,68,0.1)' : 'rgba(249,115,22,0.1)',
                      color: claim.status === 'approved' ? 'var(--success)' : claim.status === 'rejected' ? 'var(--danger)' : 'var(--warning)',
                    }}>
                      {claim.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {claim.status === 'pending' && (
                      rejecting === claim.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={rejectReason}
                            onChange={e => setRejectReason(e.target.value)}
                            placeholder="Reason..."
                            className="px-2 py-1 rounded text-xs outline-none w-32"
                            style={{ background: 'var(--bg-primary)', border: '1px solid var(--danger)', color: 'var(--text-primary)' }}
                            autoFocus
                          />
                          <button onClick={() => reject(claim.id)} disabled={loading === claim.id || !rejectReason.trim()}
                            className="px-2 py-1 rounded text-xs font-semibold" style={{ background: 'rgba(239,68,68,0.2)', color: 'var(--danger)' }}>
                            Confirm
                          </button>
                          <button onClick={() => { setRejecting(null); setRejectReason('') }}
                            className="text-xs" style={{ color: 'var(--text-muted)' }}>✕</button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button onClick={() => approve(claim.id)} disabled={loading === claim.id}
                            className="px-3 py-1.5 rounded text-xs font-semibold transition-all"
                            style={{ background: 'rgba(34,197,94,0.1)', color: 'var(--success)', border: '1px solid rgba(34,197,94,0.3)' }}>
                            ✓ Approve
                          </button>
                          <button onClick={() => setRejecting(claim.id)}
                            className="px-3 py-1.5 rounded text-xs font-semibold transition-all"
                            style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.3)' }}>
                            ✕ Reject
                          </button>
                        </div>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
