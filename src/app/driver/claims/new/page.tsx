'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import { ALLOWANCE_CAPS } from '@/lib/constants'

type ClaimType = 'meal' | 'toll' | 'overnight'

const CLAIM_OPTIONS: { type: ClaimType; label: string; icon: string; cap: string; hint: string }[] = [
  { type: 'meal', label: 'Meal', icon: '🍱', cap: `Max RM ${ALLOWANCE_CAPS.meal}/day`, hint: 'Daily meal allowance' },
  { type: 'toll', label: 'Toll', icon: '🛣️', cap: 'Actual amount', hint: 'Toll charges incurred' },
  { type: 'overnight', label: 'Overnight', icon: '🏨', cap: `Max RM ${ALLOWANCE_CAPS.overnight}/night`, hint: 'Outstation stay' },
]

export default function NewClaimPage() {
  const router = useRouter()
  const supabase = createClient()

  const [claimType, setClaimType] = useState<ClaimType>('meal')
  const [amount, setAmount] = useState('')
  const [claimDate, setClaimDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const selected = CLAIM_OPTIONS.find(o => o.type === claimType)!
  const cap = ALLOWANCE_CAPS[claimType]
  const isOverCap = cap !== Infinity && parseFloat(amount || '0') > cap

  async function submit() {
    if (!amount || parseFloat(amount) <= 0) { setError('Enter a valid amount'); return }
    setSaving(true)
    setError('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    const { error } = await supabase.from('claims').insert({
      user_id: user.id,
      claim_type: claimType,
      amount: parseFloat(amount),
      claim_date: claimDate,
      notes: notes.trim() || null,
      status: 'pending',
    })

    if (error) { setError(error.message); setSaving(false); return }
    router.push('/driver/claims')
  }

  return (
    <div className="p-4 max-w-md mx-auto">
      <div className="pt-2 mb-6">
        <button onClick={() => router.back()} className="text-sm mb-4 flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
          ← Back
        </button>
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-primary)' }}>
          New Claim
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Your boss will review and approve this</p>
      </div>

      {/* Claim type selector */}
      <div className="mb-5">
        <label className="block text-xs uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
          Claim Type
        </label>
        <div className="grid grid-cols-3 gap-2">
          {CLAIM_OPTIONS.map(opt => (
            <button
              key={opt.type}
              onClick={() => setClaimType(opt.type)}
              className="rounded-xl p-3 text-center transition-all"
              style={{
                background: claimType === opt.type ? 'rgba(245,158,11,0.1)' : 'var(--bg-surface)',
                border: `1px solid ${claimType === opt.type ? 'var(--accent)' : 'var(--border)'}`,
              }}
            >
              <p className="text-2xl mb-1">{opt.icon}</p>
              <p className="text-xs font-semibold" style={{ color: claimType === opt.type ? 'var(--accent)' : 'var(--text-secondary)', fontFamily: 'Barlow Condensed, sans-serif', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {opt.label}
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>{opt.cap}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Amount */}
      <div className="mb-4">
        <label className="block text-xs uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
          Amount (RM)
        </label>
        <div className="flex items-center rounded-lg overflow-hidden" style={{ border: `1px solid ${isOverCap ? 'var(--warning)' : 'var(--border)'}`, background: 'var(--bg-surface)' }}>
          <span className="px-3 py-3 text-sm font-mono" style={{ color: 'var(--text-muted)', borderRight: '1px solid var(--border)', background: 'var(--bg-primary)', fontFamily: 'JetBrains Mono, monospace' }}>RM</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0.00"
            className="flex-1 px-3 py-3 text-lg bg-transparent outline-none"
            style={{ color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace' }}
          />
        </div>
        {isOverCap && (
          <p className="text-xs mt-1 flex items-center gap-1" style={{ color: 'var(--warning)' }}>
            ⚠️ Amount exceeds cap (RM {cap}). Boss will see this — they may adjust.
          </p>
        )}
        {!isOverCap && selected.hint && (
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{selected.hint}</p>
        )}
      </div>

      {/* Date */}
      <div className="mb-4">
        <label className="block text-xs uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>Date</label>
        <input type="date" value={claimDate} onChange={e => setClaimDate(e.target.value)}
          className="w-full px-3 py-3 rounded-lg text-sm outline-none"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
      </div>

      {/* Notes */}
      <div className="mb-6">
        <label className="block text-xs uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>Notes (optional)</label>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          rows={2}
          placeholder="e.g. Lunch at Subang warehouse"
          className="w-full px-3 py-3 rounded-lg text-sm outline-none resize-none"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
        />
      </div>

      {error && <p className="text-sm mb-4" style={{ color: 'var(--danger)' }}>{error}</p>}

      <button
        onClick={submit}
        disabled={saving || !amount}
        className="btn-amber w-full py-4 rounded-xl text-base disabled:opacity-50"
      >
        {saving ? 'Submitting...' : 'SUBMIT CLAIM →'}
      </button>
    </div>
  )
}
