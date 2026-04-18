'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'

interface Driver {
  id: string
  full_name: string
  phone: string
  base_salary: number
  per_trip_rate: number
  ic_number: string | null
  bank_name: string | null
  bank_account: string | null
  joined_date: string | null
  is_active: boolean
}

const EMPTY_FORM = { full_name: '', phone: '', base_salary: '', per_trip_rate: '', ic_number: '', bank_name: '', bank_account: '', joined_date: '' }

export default function DriversTable({ initialDrivers }: { initialDrivers: Driver[] }) {
  const supabase = createClient()
  const [drivers, setDrivers] = useState<Driver[]>(initialDrivers)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Driver | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function openAdd() { setEditing(null); setForm(EMPTY_FORM); setShowForm(true); setError('') }
  function openEdit(d: Driver) {
    setEditing(d)
    setForm({
      full_name: d.full_name, phone: d.phone, base_salary: d.base_salary.toString(),
      per_trip_rate: d.per_trip_rate.toString(), ic_number: d.ic_number ?? '', bank_name: d.bank_name ?? '',
      bank_account: d.bank_account ?? '', joined_date: d.joined_date ?? '',
    })
    setShowForm(true)
    setError('')
  }

  async function save() {
    if (!form.full_name || !form.phone) { setError('Name and phone are required'); return }
    setSaving(true)
    setError('')

    const payload = {
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      base_salary: parseFloat(form.base_salary || '0'),
      per_trip_rate: parseFloat(form.per_trip_rate || '0'),
      ic_number: form.ic_number.trim() || null,
      bank_name: form.bank_name.trim() || null,
      bank_account: form.bank_account.trim() || null,
      joined_date: form.joined_date || null,
    }

    if (editing) {
      const { error } = await supabase.from('profiles').update(payload).eq('id', editing.id)
      if (error) { setError(error.message); setSaving(false); return }
      setDrivers(prev => prev.map(d => d.id === editing.id ? { ...d, ...payload } : d))
    } else {
      // For new drivers: admin creates via Supabase Auth invite or manual insert
      // Here we insert directly assuming admin has service role or RLS allows it
      const { data, error } = await supabase.from('profiles').insert({ ...payload, role: 'driver', is_active: true }).select().single()
      if (error) { setError(error.message + ' (Note: new driver must sign up via phone OTP first)'); setSaving(false); return }
      if (data) setDrivers(prev => [...prev, data as Driver])
    }

    setShowForm(false)
    setSaving(false)
  }

  async function toggleActive(id: string, current: boolean) {
    await supabase.from('profiles').update({ is_active: !current }).eq('id', id)
    setDrivers(prev => prev.map(d => d.id === id ? { ...d, is_active: !current } : d))
  }

  return (
    <>
      {/* Add button */}
      <div className="flex justify-end mb-4">
        <button onClick={openAdd} className="btn-amber px-5 py-2 rounded-lg text-sm">
          + ADD DRIVER
        </button>
      </div>

      {/* Slide-in form */}
      {showForm && (
        <div className="rounded-xl p-5 mb-4" style={{ background: 'var(--bg-surface)', border: '1px solid var(--accent)' }}>
          <h3 className="font-bold text-sm uppercase tracking-widest mb-4" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--accent)' }}>
            {editing ? 'Edit Driver' : 'Add New Driver'}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            {[
              { key: 'full_name', label: 'Full Name *', type: 'text', placeholder: 'Ahmad bin Ali' },
              { key: 'phone', label: 'Phone *', type: 'tel', placeholder: '0123456789' },
              { key: 'base_salary', label: 'Base Salary (RM)', type: 'number', placeholder: '1700' },
              { key: 'per_trip_rate', label: 'Per-Trip Rate (RM)', type: 'number', placeholder: '5.00' },
              { key: 'ic_number', label: 'IC Number', type: 'text', placeholder: '901234-56-7890' },
              { key: 'bank_name', label: 'Bank', type: 'text', placeholder: 'Maybank' },
              { key: 'bank_account', label: 'Account No.', type: 'text', placeholder: '1234567890' },
              { key: 'joined_date', label: 'Join Date', type: 'date', placeholder: '' },
            ].map(({ key, label, type, placeholder }) => (
              <div key={key}>
                <label className="block text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
                  {label}
                </label>
                <input type={type} value={(form as Record<string, string>)[key]} onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))}
                  placeholder={placeholder}
                  className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                  style={{ background: 'var(--bg-primary)', border: '1px solid var(--border)', color: 'var(--text-primary)' }} />
              </div>
            ))}
          </div>
          {error && <p className="text-sm mt-3" style={{ color: 'var(--danger)' }}>{error}</p>}
          <div className="flex gap-3 mt-4">
            <button onClick={save} disabled={saving} className="btn-amber px-6 py-2 rounded-lg text-sm disabled:opacity-50">
              {saving ? 'Saving...' : 'SAVE'}
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg text-sm"
              style={{ background: 'var(--bg-surface-2)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: 'var(--bg-surface-2)', borderBottom: '1px solid var(--border)' }}>
              {['Name', 'Phone', 'Base Salary', 'Per Trip', 'Bank', 'Joined', 'Status', ''].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-widest"
                  style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {drivers.map((d, i) => (
              <tr key={d.id} style={{ borderBottom: i < drivers.length - 1 ? '1px solid var(--border)' : 'none', background: 'var(--bg-surface)', opacity: d.is_active ? 1 : 0.5 }}>
                <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)' }}>{d.full_name}</td>
                <td className="px-4 py-3" style={{ color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.75rem' }}>{d.phone}</td>
                <td className="px-4 py-3 font-bold" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--accent)' }}>RM {d.base_salary.toFixed(2)}</td>
                <td className="px-4 py-3" style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-secondary)' }}>RM {d.per_trip_rate.toFixed(2)}</td>
                <td className="px-4 py-3" style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{d.bank_name ?? '—'}</td>
                <td className="px-4 py-3" style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                  {d.joined_date ? format(new Date(d.joined_date), 'd MMM yyyy') : '—'}
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => toggleActive(d.id, d.is_active)}
                    className="px-2 py-1 rounded-full text-xs font-semibold cursor-pointer"
                    style={{
                      background: d.is_active ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                      color: d.is_active ? 'var(--success)' : 'var(--danger)',
                    }}>
                    {d.is_active ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => openEdit(d)} className="text-xs" style={{ color: 'var(--accent-alt)' }}>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
