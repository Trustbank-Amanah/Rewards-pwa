import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { StaggerContainer, StaggerItem } from '@/components/page-transition';

export const instant = false;

interface CashbackTransaction {
  id: string;
  trx_no: string;
  trx_amount: number;
  points_allocated: number;
  transmission_date: string | null;
  created_at: string;
  kind: 'cashback';
}

interface Redemption {
  id: string;
  reference: string;
  srd_amount: number;
  points_redeemed: number;
  created_at: string;
  kind: 'redemption';
}

type HistoryItem = CashbackTransaction | Redemption;

export default async function TransactionsPage() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // Cashback
  const { data: cashbackData } = await supabase.rpc(
    'get_customer_cashback_history'
  );

  // Redemptions
  const { data: redemptionsData } = await supabase.rpc(
    'get_customer_redemptions_v2'
  );

  const cashback: CashbackTransaction[] = (
    (cashbackData as CashbackTransaction[] | null) ?? []
  ).map((t) => ({ ...t, kind: 'cashback' as const }));

  const redemptions: Redemption[] = (
    (redemptionsData as Redemption[] | null) ?? []
  ).map((r) => ({ ...r, kind: 'redemption' as const }));

  // Combineer en sorteer op datum
  const all: HistoryItem[] = [...cashback, ...redemptions].sort((a, b) => {
    const dateA = a.kind === 'cashback' ? (a.transmission_date ?? a.created_at) : a.created_at;
    const dateB = b.kind === 'cashback' ? (b.transmission_date ?? b.created_at) : b.created_at;
    return new Date(dateB).getTime() - new Date(dateA).getTime();
  });

  // Groepeer per maand
  const grouped: Record<string, HistoryItem[]> = {};
  all.forEach((item) => {
    const date = item.kind === 'cashback' ? (item.transmission_date ?? item.created_at) : item.created_at;
    const monthKey = new Date(date).toLocaleDateString('nl-NL', {
      year: 'numeric',
      month: 'long',
    });
    if (!grouped[monthKey]) grouped[monthKey] = [];
    grouped[monthKey]!.push(item);
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <header
        className="sticky top-0 z-10"
        style={{ backgroundColor: '#0A1F44' }}
      >
        <div className="w-full px-4 py-4 relative flex items-center justify-between">
          <Link
            href="/home"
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
        {all.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-sm text-slate-500">Nog geen geschiedenis.</p>
            <p className="text-xs text-slate-400 mt-1">
              Je cashback en inwisselingen verschijnen hier.
            </p>
          </div>
        ) : (
          <StaggerContainer className="space-y-6">
            {Object.entries(grouped).map(([month, items]) => (
              <div key={month}>
                <p className="text-xs uppercase tracking-wide text-slate-500 mb-2 px-1">
                  {month}
                </p>
                <ul className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  {items.map((item) => (
                    <StaggerItem key={item.id}>
                    <li
                      key={item.id}
                      className="flex justify-between items-center px-4 py-3 border-b border-slate-100 last:border-0"
                    >
                      <div className="flex-1 min-w-0">
                        {item.kind === 'cashback' ? (
                          <>
                            <p
                              className="text-sm font-medium truncate"
                              style={{ color: '#0A1F44' }}
                            >
                              Aankoop SRD {item.trx_amount.toFixed(2)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {new Date(
                                item.transmission_date ?? item.created_at
                              ).toLocaleString('nl-NL')}
                            </p>
                            <p className="text-xs text-slate-400 font-mono truncate">
                              TRX #{item.trx_no}
                            </p>
                          </>
                        ) : (
                          <>
                            <p
                              className="text-sm font-medium truncate"
                              style={{ color: '#0A1F44' }}
                            >
                              Ingewisseld bij bank
                            </p>
                            <p className="text-xs text-slate-500">
                              {new Date(item.created_at).toLocaleString('nl-NL')}
                            </p>
                            <p className="text-xs text-slate-400 font-mono truncate">
                              {item.reference}
                            </p>
                          </>
                        )}
                      </div>
                      <div className="text-right ml-3">
                        {item.kind === 'cashback' ? (
                          <>
                            <p className="text-sm font-bold text-green-600">
                              +{item.points_allocated.toFixed(2)} pt
                            </p>
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-800">
                              CASHBACK
                            </span>
                          </>
                        ) : (
                          <>
                            <p className="text-sm font-bold text-red-600">
                              -{item.points_redeemed.toFixed(2)} pt
                            </p>
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-800">
                              INGEWISSELD
                            </span>
                          </>
                        )}
                      </div>
                    </li>
                    </StaggerItem>
                  ))}
                </ul>
              </div>
            ))}
          </StaggerContainer>
        )}
      </main>
    </div>
  );
}