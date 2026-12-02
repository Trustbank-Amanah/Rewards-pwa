import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';

export const instant = false;

interface MerchantScan {
  id: string;
  reference: string;
  srd_amount: number;
  points_redeemed: number;
  status: string;
  bank_reference: string | null;
  created_at: string;
  paid_at: string | null;
}

export default async function MerchantTransactionsPage() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/merchant-login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'merchant') {
    redirect('/merchant-login');
  }

  const { data, error } = await supabase.rpc('get_merchant_bank_scans');

  if (error) {
    console.error('Merchant scans error:', error);
  }

  const scans: MerchantScan[] = ((data as MerchantScan[] | null) ?? []).map(
    (s) => ({
      id: s.id,
      reference: s.reference,
      srd_amount: Number(s.srd_amount),
      points_redeemed: Number(s.points_redeemed),
      status: s.status,
      bank_reference: s.bank_reference,
      created_at: s.created_at,
      paid_at: s.paid_at,
    })
  );

  // Groepeer per maand
  const grouped: Record<string, MerchantScan[]> = {};
  scans.forEach((s) => {
    const monthKey = new Date(s.created_at).toLocaleDateString('nl-NL', {
      year: 'numeric',
      month: 'long',
    });
    if (!grouped[monthKey]) grouped[monthKey] = [];
    grouped[monthKey]!.push(s);
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <header
        className="sticky top-0 z-10"
        style={{ backgroundColor: '#0A1F44' }}
      >
        <div className="w-full px-4 py-4 relative flex items-center justify-between">
          <Link
            href="/merchant"
            className="text-sm text-white/80 hover:text-white z-10"
          >
            ← Terug
          </Link>
          <span
            className="absolute left-1/2 -translate-x-1/2 text-white text-2xl"
            style={{
              fontFamily: 'var(--font-playfair)',
              fontStyle: 'italic',
              fontWeight: 700,
              letterSpacing: '0.02em',
            }}
          >
            Geschiedenis
          </span>
          <div className="w-16" />
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 pb-24">
        {scans.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-sm text-slate-500">Nog geen geschiedenis.</p>
            <p className="text-xs text-slate-400 mt-1">
              Je scan-acties verschijnen hier zodra de bank je QR heeft
              gescand.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(grouped).map(([month, items]) => (
              <div key={month}>
                <p className="text-xs uppercase tracking-wide text-slate-500 mb-2 px-1">
                  {month}
                </p>
                <ul className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  {items.map((s) => (
                    <li
                      key={s.id}
                      className="flex justify-between items-center px-4 py-3 border-b border-slate-100 last:border-0"
                    >
                      <div className="flex-1 min-w-0">
                        <p
                          className="text-sm font-medium truncate"
                          style={{ color: '#0A1F44' }}
                        >
                          Scan bij bank
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(s.created_at).toLocaleString('nl-NL')}
                        </p>
                        <p className="text-xs text-slate-400 font-mono truncate">
                          {s.reference}
                        </p>
                        {s.bank_reference && (
                          <p className="text-xs text-green-600">
                            Bank ref: {s.bank_reference}
                          </p>
                        )}
                      </div>
                      <div className="text-right ml-3">
                        <p className="text-sm font-bold text-red-600">
                          -{s.points_redeemed.toFixed(2)} pt
                        </p>
                        <p className="text-xs text-slate-500">
                          SRD {s.srd_amount.toFixed(2)}
                        </p>
                        <span
                          className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${
                            s.status === 'paid'
                              ? 'bg-green-100 text-green-800'
                              : s.status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {s.status.toUpperCase()}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}