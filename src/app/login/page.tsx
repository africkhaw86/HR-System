'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Step = 'phone' | 'otp'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()

  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function sendOtp() {
    setError('')
    setLoading(true)
    const formatted = phone.startsWith('+') ? phone : `+60${phone.replace(/^0/, '')}`
    const { error } = await supabase.auth.signInWithOtp({ phone: formatted })
    setLoading(false)
    if (error) { setError(error.message); return }
    setStep('otp')
  }

  async function verifyOtp() {
    setError('')
    setLoading(true)
    const formatted = phone.startsWith('+') ? phone : `+60${phone.replace(/^0/, '')}`
    const { data, error } = await supabase.auth.verifyOtp({ phone: formatted, token: otp, type: 'sms' })
    if (error) { setError(error.message); setLoading(false); return }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user!.id)
      .single()

    router.push(profile?.role === 'admin' ? '/admin' : '/driver')
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--bg-primary)' }}>
      {/* Background grid */}
      <div className="fixed inset-0 opacity-5" style={{
        backgroundImage: 'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />

      <div className="relative w-full max-w-sm animate-fade-up">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded" style={{ background: 'var(--accent)' }}>
              <svg viewBox="0 0 32 32" fill="none" className="w-full h-full p-1.5">
                <path d="M4 22L10 8h12l6 14H4z" fill="#000" />
                <circle cx="10" cy="24" r="3" fill="#000" />
                <circle cx="22" cy="24" r="3" fill="#000" />
              </svg>
            </div>
            <span className="text-2xl font-display font-bold tracking-widest" style={{ color: 'var(--text-primary)', fontFamily: 'Barlow Condensed, sans-serif', letterSpacing: '0.15em' }}>
              FLEETOPS
            </span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Driver & Payroll Management</p>
        </div>

        {/* Card */}
        <div className="rounded-xl p-8" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
          {step === 'phone' ? (
            <>
              <h2 className="text-xl font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>Sign in</h2>
              <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>Enter your Malaysian mobile number</p>

              <div className="mb-4">
                <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                  Phone Number
                </label>
                <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
                  <span className="px-3 py-3 text-sm flex items-center" style={{ color: 'var(--text-muted)', borderRight: '1px solid var(--border)', background: 'var(--bg-surface-2)' }}>
                    +60
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendOtp()}
                    placeholder="12-345 6789"
                    className="flex-1 px-3 py-3 text-sm bg-transparent outline-none"
                    style={{ color: 'var(--text-primary)' }}
                    autoFocus
                  />
                </div>
              </div>

              {error && <p className="text-sm mb-4" style={{ color: 'var(--danger)' }}>{error}</p>}

              <button
                onClick={sendOtp}
                disabled={loading || !phone}
                className="btn-amber w-full py-3 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Sending...' : 'Send OTP →'}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => { setStep('phone'); setOtp(''); setError('') }}
                className="flex items-center gap-1 text-sm mb-6"
                style={{ color: 'var(--text-muted)' }}
              >
                ← Back
              </button>
              <h2 className="text-xl font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>Enter OTP</h2>
              <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
                Code sent to +60{phone.replace(/^0/, '')}
              </p>

              <div className="mb-4">
                <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                  6-Digit Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={e => e.key === 'Enter' && verifyOtp()}
                  placeholder="------"
                  className="w-full px-4 py-3 rounded-lg text-center text-2xl tracking-widest bg-transparent outline-none"
                  style={{ border: '1px solid var(--border)', color: 'var(--accent)', background: 'var(--bg-primary)', fontFamily: 'JetBrains Mono, monospace' }}
                  autoFocus
                />
              </div>

              {error && <p className="text-sm mb-4" style={{ color: 'var(--danger)' }}>{error}</p>}

              <button
                onClick={verifyOtp}
                disabled={loading || otp.length !== 6}
                className="btn-amber w-full py-3 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Verifying...' : 'Verify & Sign In →'}
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  )
}
