import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { StaggerContainer, StaggerItem } from '@/components/page-transition';


export const instant = false;

interface MerchantTransaction {
  id: string;
  log_id: string;
  line_no: string;
  trs_date: string | null;
  trs_time: string | null;
  trans_amount: number;
  points_allocated: number;
  created_at: string;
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

  const { data: txnData, error } = await supabase.rpc(
    'get_merchant_cashback_history'
  );

  if (error) {
    console.error('Merchant cashback history error:', error);
  }

  const transactions: MerchantTransaction[] = (
    (txnData as MerchantTransaction[] | null) ?? []
  ).map((t) => ({
    id: t.id,
    log_id: t.log_id,
    line_no: t.line_no,
    trs_date: t.trs_date,
    trs_time: t.trs_time,
    trans_amount: Number(t.trans_amount),
    points_allocated: Number(t.points_allocated),
    created_at: t.created_at,
  }));

  // Groepeer per maand (op basis van created_at)
  const grouped: Record<string, MerchantTransaction[]> = {};
  transactions.forEach((t) => {
    const date = t.created_at;
    const monthKey = new Date(date).toLocaleDateString('nl-NL', {
      year: 'numeric',
      month: 'long',
    });
    if (!grouped[monthKey]) grouped[monthKey] = [];
    grouped[monthKey]!.push(t);
  });

  return (
    <StaggerContainer className="min-h-screen bg-slate-50">
      {/* Header */}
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
            Cashback
          </span>
          <div className="w-16" />
        </div>
      </header>

      {/* Content */}
      <main className="max-w-md mx-auto px-4 py-6 pb-24">
        {transactions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-sm text-slate-500">
              Nog geen cashback-transacties.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Je cashback verschijnt hier zodra de bank je transacties heeft
              verwerkt.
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
                  {items.map((t) => (
                    <StaggerItem key={t.id}>
                    <li
                      key={t.id}
                      className="flex justify-between items-center px-4 py-3 border-b border-slate-100 last:border-0"
                    >
                      <div className="flex-1 min-w-0">
                        <p
                          className="text-sm font-medium truncate"
                          style={{ color: '#0A1F44' }}
                        >
                          Aankoop SRD {t.trans_amount.toFixed(2)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {t.trs_date} {t.trs_time}
                        </p>
                        <p className="text-xs text-slate-400 font-mono truncate">
                          LOG {t.log_id}/{t.line_no}
                        </p>
                      </div>
                      <div className="text-right ml-3">
                        <p className="text-sm font-bold text-green-600">
                          +{t.points_allocated.toFixed(2)} pt
                        </p>
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-800">
                          CASHBACK
                        </span>
                      </div>
                    </li>
                    </StaggerItem>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </main>
    </StaggerContainer>
  );
}