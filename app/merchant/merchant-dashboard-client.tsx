'use client';

import Link from 'next/link';
import Image from 'next/image';
import { SlideInUp, StaggerContainer, StaggerItem } from '@/components/page-transition';

interface Props {
  merchantName: string;
  cifNumber: string;
  pointsBalance: number;
}

export default function MerchantDashboardClient({
  merchantName,
  cifNumber,
  pointsBalance,
}: Props) {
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
            Merchant
          </span>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 pb-24">
        {/* Saldo-card */}
        <SlideInUp>
        <div
          className="rounded-2xl overflow-hidden mb-4 relative"
          style={{
            backgroundImage: 'url(/card_background.png)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative p-6 text-center">
            <p className="text-xs uppercase tracking-wide text-white/80">
              Mijn cashback saldo
            </p>
            <p className="text-4xl font-bold mt-1 text-white">
              {pointsBalance.toFixed(2)} punten
            </p>
            <p className="text-xs text-white/60 mt-1">
              100 SRD = 1 punt
            </p>
            {cifNumber && (
              <p className="text-xs text-white/60 mt-3 font-mono">
                CIF: {cifNumber}
              </p>
            )}
            <p className="text-sm text-white/90 mt-2">
              {merchantName}
            </p>
          </div>
        </div>
        </SlideInUp>

        {/* Navigatie-knoppen */}
        <StaggerContainer>
          <StaggerItem>
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Link
            href="/merchant/transactions"
            className="bg-white text-center py-3 rounded-xl font-semibold transition hover:bg-slate-50"
            style={{ borderWidth: 1, borderColor: '#b8b2a0', color: '#0A1F44' }}
          >
            Cashback geschiedenis
          </Link>
          <Link
            href="/merchant/profile"
            className="bg-white text-center py-3 rounded-xl font-semibold transition hover:bg-slate-50"
            style={{ borderWidth: 1, borderColor: '#b8b2a0', color: '#0A1F44' }}
          >
            Profiel
          </Link>
        </div>
        </StaggerItem>

        {/* Uitleg-box */}
        <StaggerItem>
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-900">
          <p className="font-semibold mb-1">Hoe werkt cashback voor merchants?</p>
          <p>
            Elke keer dat een klant bij jou betaalt met de Trustbank Amanah
            debetkaart, ontvang je automatisch cashback. Voor elke SRD 100 die
            bij jou wordt besteed, ontvang je 1 punt. Elk punt is SRD 1
            cashback waard.
          </p>
        </div>
        </StaggerItem>
        </StaggerContainer>
      </main>
    </div>
  );
}