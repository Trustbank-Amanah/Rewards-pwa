import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';

export const instant = false;

interface PendingScan {
  id: string;
  reference: string;
  customer_name: string | null;
  account_number: string | null;
  srd_amount: number;
  points_redeemed: number;
  status: string;
  created_at: string;
}

export default async function BankPendingPage() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/bank-login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'bank_admin') {
    redirect('/bank-login');
  }

  const { data, error } = await supabase.rpc('get_bank_pending_scans');

  if (error) {
    console.error('Pending scans error:', error);
  }

  const scans: PendingScan[] = ((data as PendingScan[] | null) ?? []).map((s) => ({
    id: s.id,
    reference: s.reference,
    customer_name: s.customer_name,
    account_number: s.account_number,
    srd_amount: Number(s.srd_amount),
    points_redeemed: Number(s.points_redeemed),
    status: s.status,
    created_at: s.created_at,
  }));

  const totalSrd = scans.reduce((sum, s) => sum + s.srd_amount, 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <header
        className="sticky top-0 z-10"
        style={{ backgroundColor: '#0A1F44' }}
      >
        <div className="w-full px-4 py-4 relative flex items-center justify-between">
          <Link
            href="/bank"
            className="text-sm text-white/80 hover:text-white z-10"
          >
            ← Terug
          </Link>
          <span
            className="absolute left-1/2 -translate-x-1/2 text-white text-xl"
            style={{
              fontFamily: 'var(--font-playfair)',
              fontStyle: 'italic',
              fontWeight: 700,
            }}
          >
            Uitbetalingen
          </span>
          <div className="w-16" />
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 pb-24">
        {scans.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-sm text-slate-500">Geen openstaande uitbetalingen.</p>
            <p className="text-xs text-slate-400 mt-1">
              Scan een QR-code om een nieuwe uitbetaling te registreren.
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-4 text-center">
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Totaal openstaand
              </p>
              <p className="text-3xl font-bold mt-1" style={{ color: '#0A1F44' }}>
                SRD {totalSrd.toFixed(2)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {scans.length} uitbetaling{scans.length !== 1 ? 'en' : ''}
              </p>
            </div>

            <ul className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              {scans.map((s) => (
                <li
                  key={s.id}
                  className="px-4 py-3 border-b border-slate-100 last:border-0"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: '#0A1F44' }}>
                        {s.customer_name ?? 'Onbekende klant'}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        {s.account_number
                          ? `${s.account_number.slice(0, 6)} •••• ${s.account_number.slice(-4)}`
                          : '—'}
                      </p>
                      <p className="text-xs text-slate-400">
                        {new Date(s.created_at).toLocaleString('nl-NL')}
                      </p>
                      <p className="text-xs text-slate-400 font-mono">
                        {s.reference}
                      </p>
                    </div>
                    <div className="text-right ml-3">
                      <p className="text-sm font-bold" style={{ color: '#0A1F44' }}>
                        SRD {s.srd_amount.toFixed(2)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {s.points_redeemed.toFixed(2)} pt
                      </p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-800">
                        {s.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-900">
              <p className="font-medium mb-1">Wat gebeurt hierna?</p>
              <p>
                De admin verwerkt deze uitbetalingen in het admin dashboard.
                Zodra een uitbetaling is verwerkt, verdwijnt hij uit deze lijst.
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}