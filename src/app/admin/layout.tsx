export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import SignOutButton from '@/components/SignOutButton'

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: '◈' },
  { href: '/admin/attendance', label: 'Attendance', icon: '◷' },
  { href: '/admin/claims', label: 'Claims', icon: '◎' },
  { href: '/admin/drivers', label: 'Drivers', icon: '◉' },
  { href: '/admin/payroll', label: 'Payroll', icon: '◆' },
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('full_name, role').eq('id', user.id).single()
  if (profile?.role !== 'admin') redirect('/driver')

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--bg-primary)' }}>
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 flex flex-col" style={{ background: 'var(--bg-surface)', borderRight: '1px solid var(--border)' }}>
        {/* Logo */}
        <div className="px-5 py-5" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-6 h-6 rounded flex-shrink-0" style={{ background: 'var(--accent)' }}>
              <svg viewBox="0 0 24 24" fill="none" className="w-full h-full p-1">
                <path d="M2 17L7 6h10l5 11H2z" fill="#000" />
                <circle cx="7" cy="19" r="2" fill="#000" />
                <circle cx="17" cy="19" r="2" fill="#000" />
              </svg>
            </div>
            <span className="font-bold tracking-widest text-sm" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-primary)' }}>
              FLEETOPS
            </span>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Admin Panel</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-2">
          {NAV.map(({ href, label, icon }) => (
            <Link key={href} href={href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 text-sm transition-colors group"
              style={{ color: 'var(--text-muted)' }}>
              <span className="text-base" style={{ color: 'var(--accent)', fontFamily: 'monospace' }}>{icon}</span>
              {label}
            </Link>
          ))}
        </nav>

        {/* Bottom */}
        <div className="px-4 py-4" style={{ borderTop: '1px solid var(--border)' }}>
          <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>{profile?.full_name}</p>
          <SignOutButton />
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
