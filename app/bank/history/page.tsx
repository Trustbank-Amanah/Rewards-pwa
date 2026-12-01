import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';

export const instant = false;

interface BankScan {
  id: string;
  reference: string;
  customer_name: string | null;
  account_number: string | null;
  srd_amount: number | null;
  points_redeemed: number | null;
  status: string;
  bank_reference: string | null;
  error_message: string | null;
  created_at: string;
  paid_at: string | null;
}

export default async function BankHistoryPage() {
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

  const { data, error } = await supabase.rpc('get_bank_scans', {
    p_status: null,
  });

  if (error) {
    console.error('Bank scans error:', error);
  }

  const scans: BankScan[] = ((data as BankScan[] | null) ?? []).map((s) => ({
    id: s.id,
    reference: s.reference,
    customer_name: s.customer_name,
    account_number: s.account_number,
    srd_amount: s.srd_amount !== null ? Number(s.srd_amount) : null,
    points_redeemed: s.points_redeemed !== null ? Number(s.points_redeemed) : null,
    status: s.status,
    bank_reference: s.bank_reference,
    error_message: s.error_message,
    created_at: s.created_at,
    paid_at: s.paid_at,
  }));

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
            Geschiedenis
          </span>
          <div className="w-16" />
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 pb-24">
        {scans.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-sm text-slate-500">Nog geen scans.</p>
            <p className="text-xs text-slate-400 mt-1">
              Scan een QR-code om te beginnen.
            </p>
          </div>
        ) : (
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
                    {s.bank_reference && (
                      <p className="text-xs text-green-600 mt-1">
                        Bank ref: {s.bank_reference}
                      </p>
                    )}
                  </div>
                  <div className="text-right ml-3">
                    {s.srd_amount !== null && (
                      <p className="text-sm font-bold" style={{ color: '#0A1F44' }}>
                        SRD {s.srd_amount.toFixed(2)}
                      </p>
                    )}
                    {s.points_redeemed !== null && (
                      <p className="text-xs text-slate-500">
                        {s.points_redeemed.toFixed(2)} pt
                      </p>
                    )}
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-medium ${
                        s.status === 'paid'
                          ? 'bg-green-100 text-green-800'
                          : s.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : s.status === 'failed'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      {s.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}