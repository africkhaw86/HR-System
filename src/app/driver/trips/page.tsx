'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { format, startOfMonth, endOfMonth } from 'date-fns'

interface Trip {
  id: string
  trip_date: string
  destination: string
  notes: string | null
}

interface Profile {
  per_trip_rate: number
}

export default function TripsPage() {
  const supabase = createClient()
  const [trips, setTrips] = useState<Trip[]>([])
  const [profile, setProfile] = useState<Profile | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [destination, setDestination] = useState('')
  const [tripDate, setTripDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadData = useCallback(async (uid: string) => {
    const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd')
    const monthEnd = format(endOfMonth(new Date()), 'yyyy-MM-dd')

    const [{ data: tripsData }, { data: profileData }] = await Promise.all([
      supabase.from('trips').select('id, trip_date, destination, notes').eq('user_id', uid)
        .gte('trip_date', monthStart).lte('trip_date', monthEnd).order('trip_date', { ascending: false }),
      supabase.from('profiles').select('per_trip_rate').eq('id', uid).single(),
    ])
    setTrips((tripsData ?? []) as Trip[])
    setProfile(profileData as Profile | null)
  }, [supabase])

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) { setUserId(user.id); loadData(user.id) }
    })
  }, [supabase, loadData])

  async function addTrip() {
    if (!userId || !destination.trim()) return
    setSaving(true)
    setError('')
    const { error } = await supabase.from('trips').insert({
      user_id: userId,
      trip_date: tripDate,
      destination: destination.trim(),
      notes: notes.trim() || null,
    })
    if (error) { setError(error.message); setSaving(false); return }
    await loadData(userId)
    setDestination('')
    setNotes('')
    setTripDate(format(new Date(), 'yyyy-MM-dd'))
    setShowForm(false)
    setSaving(false)
  }

  const perTrip = profile?.per_trip_rate ?? 0
  const totalEarnings = trips.length * perTrip

  return (
    <div className="p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 pt-2">
        <div>
          <p className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
            {format(new Date(), 'MMMM yyyy')}
          </p>
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-primary)' }}>
            My Trips
          </h1>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-amber px-4 py-2 rounded-lg text-sm">
          + LOG TRIP
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="rounded-xl p-4" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
          <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>Total Trips</p>
          <p className="text-4xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--accent)' }}>{trips.length}</p>
        </div>
        <div className="rounded-xl p-4" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
          <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>Trip Earnings</p>
          <p className="text-2xl font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--success)' }}>RM {totalEarnings.toFixed(2)}</p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>RM {perTrip.toFixed(2)}/trip</p>
        </div>
      </div>

      {/* Add trip form */}
      {showForm && (
        <div className="rounded-xl p-4 mb-4" style={{ background: 'var(--bg-surface)', border: '1px solid var(--accent)' }}>
          <h3 className="font-bold text-sm uppercase tracking-widest mb-4" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--accent)' }}>
            Log New Trip
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>Date</label>
              <input type="date" value={tripDate} onChange={e => setTripDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>Destination *</label>
              <input type="text" value={destination} onChange={e => setDestination(e.target.value)} placeholder="e.g. Port Klang Warehouse"
                className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>Notes (optional)</label>
              <input type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any remarks"
                className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
            </div>
            {error && <p className="text-sm" style={{ color: 'var(--danger)' }}>{error}</p>}
            <div className="flex gap-2">
              <button onClick={addTrip} disabled={saving || !destination.trim()} className="btn-amber flex-1 py-2 rounded-lg text-sm disabled:opacity-50">
                {saving ? 'Saving...' : 'SAVE TRIP'}
              </button>
              <button onClick={() => { setShowForm(false); setError('') }}
                className="px-4 py-2 rounded-lg text-sm"
                style={{ background: 'var(--bg-surface-2)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Trip list */}
      {trips.length === 0 ? (
        <div className="text-center py-12" style={{ color: 'var(--text-muted)' }}>
          <p className="text-lg" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>No trips this month</p>
          <p className="text-sm mt-1">Tap + LOG TRIP to add your first trip</p>
        </div>
      ) : (
        <div className="space-y-2">
          {trips.map(trip => (
            <div key={trip.id} className="rounded-xl px-4 py-3 flex items-center justify-between"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{trip.destination}</p>
                {trip.notes && <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{trip.notes}</p>}
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{format(new Date(trip.trip_date), 'd MMM yyyy')}</p>
              </div>
              <p className="text-sm font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--success)' }}>
                +RM {perTrip.toFixed(2)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
