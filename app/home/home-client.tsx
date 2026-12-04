'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import QRModal from './qr-modal';
import { motion } from 'framer-motion';
import { SlideInUp, StaggerContainer, StaggerItem } from '@/components/page-transition';

interface Props {
  profileName: string;
  accountNumber: string;
  pointsBalance: number;
}

export default function HomeClient({
  profileName,
  accountNumber,
  pointsBalance,
}: Props) {
  const [qrOpen, setQrOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
          <header
            className="sticky top-0 z-10"
            style={{
              backgroundColor: '#ffffff',
              height: 80,
              boxShadow: '0 2px 8px rgba(10, 31, 68, 0.08)',
              borderBottom: '1px solid #E2DFD9',
            }}
          >
            <div className="max-w-md mx-auto px-4 h-full flex items-center gap-3">
              <Image
                src="/Amanah_logo.png"
                alt="Amanah"
                width={80}
                height={30}
                style={{ width: 'auto', height: 30 }}
              />
              <span
                className="text-lg"
                style={{
                  fontFamily: 'var(--font-playfair)',
                  fontStyle: 'italic',
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                  color: '#0A1F44',
                }}
              >
                Amanah Rewards
              </span>
            </div>
          </header>

      <main className="max-w-md mx-auto p-4 pb-24">
        <SlideInUp>
        {/* Saldo-card */}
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
            {accountNumber && (
              <p className="text-xs text-white/60 mt-3 font-mono">
                {accountNumber.slice(0, 6)} •••• •••• {accountNumber.slice(-4)}
              </p>
            )}
          </div>
        </div>
        </SlideInUp>

        {/* QR-knop */}
        <StaggerContainer>
          <StaggerItem>
        <button
          onClick={() => setQrOpen(true)}
          disabled={pointsBalance <= 0}
          className="w-full text-white py-3.5 rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition mb-3"
          style={{ backgroundColor: '#0A1F44' }}
        >
          Toon QR aan de bank
        </button>
        </StaggerItem>

        {/* Twee navigatie-knoppen */}
        <StaggerItem>
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Link
            href="/home/transactions"
            className="bg-white text-center py-3 rounded-xl font-semibold transition hover:bg-slate-50"
            style={{ borderWidth: 1, borderColor: '#b8b2a0', color: '#0A1F44' }}
          >
            Cashback transacties
          </Link>
          <Link
            href="/home/profile"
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
          <p className="font-semibold mb-1">Hoe werkt cashback?</p>
          <p>
            Bij elke aankoop met je Trustbank Amanah debetkaart spaar je
            automatisch cashback. Voor elke SRD 100 die je besteedt, ontvang je
            1 punt.
          </p>
        </div>
        </StaggerItem>
        </StaggerContainer>
      </main>

      {/* QR-modal */}
      <QRModal open={qrOpen} onClose={() => setQrOpen(false)} />
    </div>
    
  );
}