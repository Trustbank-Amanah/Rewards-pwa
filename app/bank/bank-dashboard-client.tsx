'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';

interface Props {
  fullName: string;
  email: string;
}

export default function BankDashboardClient({ fullName, email }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (!confirm('Weet je zeker dat je wilt uitloggen?')) return;
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/bank-login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header
        className="sticky top-0 z-10"
        style={{ backgroundColor: '#0A1F44' }}
      >
        <div className="max-w-md mx-auto px-4 py-3 flex items-center gap-3">
          <Image
            src="/Amanah_logo.png"
            alt="Amanah"
            width={120}
            height={32}
            className="h-8 w-auto"
            style={{ width: 'auto', height: 'auto' }}
          />
          <span
            className="text-white text-lg"
            style={{
              fontFamily: 'var(--font-playfair)',
              fontStyle: 'italic',
              fontWeight: 700,
              letterSpacing: '0.02em',
            }}
          >
            Bank
          </span>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 pb-24">
        {/* Welkom */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-4">
          <p className="text-xs text-slate-500">Ingelogd als</p>
          <p className="text-lg font-bold" style={{ color: '#0A1F44' }}>
            {fullName}
          </p>
          <p className="text-xs text-slate-500">{email}</p>
        </div>

        {/* Acties */}
        <div className="space-y-3 mb-6">
          <Link
            href="/bank/scan"
            className="block w-full text-white py-4 rounded-xl font-semibold text-center transition"
            style={{ backgroundColor: '#0A1F44' }}
          >
            📷 Scan QR van klant
          </Link>
          {/* <Link
            href="/bank/pending"
            className="block w-full bg-white py-4 rounded-xl font-semibold text-center transition hover:bg-slate-50"
            style={{ borderWidth: 1, borderColor: '#b8b2a0', color: '#0A1F44' }}
          >
            💰 Uitbetalingen
          </Link> */}
          <Link
            href="/bank/history"
            className="block w-full bg-white py-4 rounded-xl font-semibold text-center transition hover:bg-slate-50"
            style={{ borderWidth: 1, borderColor: '#b8b2a0', color: '#0A1F44' }}
          >
            📋 Scan geschiedenis
          </Link>
        </div>

        {/* Uitloggen */}
        <button
          onClick={handleLogout}
          disabled={loading}
          className="w-full bg-white py-3.5 rounded-xl font-semibold transition hover:bg-slate-50 disabled:opacity-50"
          style={{ borderWidth: 1, borderColor: '#b8b2a0', color: '#C0392B' }}
        >
          {loading ? 'Bezig...' : 'Uitloggen'}
        </button>
      </main>
    </div>
  );
}