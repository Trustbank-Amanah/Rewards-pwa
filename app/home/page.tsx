import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import HomeClient from './home-client';

export const instant = false;

export default async function HomePage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, account_number, points_balance, status')
    .eq('id', user.id)
    .single();

  if (!profile) {
    redirect('/login');
  }

  return (
    <HomeClient
      profileName={profile.full_name ?? 'Klant'}
      accountNumber={profile.account_number ?? ''}
      pointsBalance={Number(profile.points_balance ?? 0)}
    />
  );
}