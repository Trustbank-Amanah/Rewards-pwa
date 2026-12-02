import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';

export const instant = false;

interface Redemption {
  id: string;
  reference: string;
  srd_amount: number;
  points_redeemed: number;
  status: string;
  created_at: string;
  kind: 'redemption';
}

interface BankScan {
  id: string;
  reference: string;
  srd_amount: number;
  points_redeemed: number;
  status: string;
  created_at: string;
  paid_at: string | null;
  kind: 'bank_scan';
}

type HistoryItem = Redemption | BankScan;

export default async function TransactionsPage() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  // Redemptions (inwisselingen bij de bank)
  const { data: redemptionsData } = await supabase.rpc(
    'get_customer_redemptions_v2'
  );

  // Bank scans (als die er zijn)
  const { data: bankScansData } = await supabase.rpc(
    'get_customer_bank_scans'
  );

  const redemptions: Redemption[] = (
    (redemptionsData as Omit<Redemption, 'kind'>[] | null) ?? []
  ).map((r) => ({ ...r, kind: 'redemption' as const }));

  const bankScans: BankScan[] = (
    (bankScansData as Omit<BankScan, 'kind'>[] | null) ?? []
  ).map((s) => ({ ...s, kind: 'bank_scan' as const }));

  const all: HistoryItem[] = [...redemptions, ...bankScans].sort((a, b) => {
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  // Groepeer per maand
  const grouped: Record<string, HistoryItem[]> = {};
  all.forEach((item) => {
    const monthKey = new Date(item.created_at).toLocaleDateString('nl-NL', {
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
              Je inwisselingen en scan-acties verschijnen hier.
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
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="flex justify-between items-center px-4 py-3 border-b border-slate-100 last:border-0"
                    >
                      <div className="flex-1 min-w-0">
                        <p
                          className="text-sm font-medium truncate"
                          style={{ color: '#0A1F44' }}
                        >
                          {item.kind === 'redemption'
                            ? 'Ingewisseld bij bank'
                            : 'Scan bij bank'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(item.created_at).toLocaleString('nl-NL')}
                        </p>
                        <p className="text-xs text-slate-400 font-mono truncate">
                          {item.reference}
                        </p>
                      </div>
                      <div className="text-right ml-3">
                        <p className="text-sm font-bold text-red-600">
                          -{item.points_redeemed.toFixed(2)} pt
                        </p>
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-800">
                          {item.kind === 'redemption'
                            ? 'INGEWISSELD'
                            : 'SCAN'}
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