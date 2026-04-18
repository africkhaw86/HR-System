export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import ClaimsInbox from '@/components/admin/ClaimsInbox'

export default async function AdminClaimsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: claims } = await supabase
    .from('claims')
    .select('*, profiles(full_name, phone)')
    .order('claim_date', { ascending: false })
    .limit(100)

  return (
    <div className="p-6">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)', fontFamily: 'Barlow Condensed, sans-serif' }}>
          Allowance Management
        </p>
        <h1 className="text-3xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif', color: 'var(--text-primary)' }}>
          Claims Inbox
        </h1>
      </div>
      <ClaimsInbox initialClaims={claims ?? []} adminId={user.id} />
    </div>
  )
}
