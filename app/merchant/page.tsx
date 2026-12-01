import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import MerchantDashboardClient from './merchant-dashboard-client';

export const instant = false;

export default async function MerchantDashboard() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/merchant-login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role, full_name, cif_number, points_balance, status')
    .eq('id', user.id)
    .single();

  if (!profile) {
    redirect('/merchant-login');
  }

  if (profile.role !== 'merchant') {
    // Als het een customer is die per ongeluk op /merchant komt
    await supabase.auth.signOut();
    redirect('/merchant-login');
  }

  return (
    <MerchantDashboardClient
      merchantName={profile.full_name ?? 'Merchant'}
      cifNumber={profile.cif_number ?? ''}
      pointsBalance={Number(profile.points_balance ?? 0)}
    />
  );
}