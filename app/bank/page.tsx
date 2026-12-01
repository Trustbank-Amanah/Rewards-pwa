import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import BankDashboardClient from './bank-dashboard-client';

export const instant = false;

export default async function BankDashboard() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/bank-login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role, full_name, email')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'bank_admin') {
    await supabase.auth.signOut();
    redirect('/bank-login');
  }

  return (
    <BankDashboardClient
      fullName={profile.full_name ?? 'Bank Medewerker'}
      email={profile.email ?? ''}
    />
  );
}