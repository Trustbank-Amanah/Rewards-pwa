'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { PageTransition } from '@/components/page-transition';

type Step = 'cif' | 'pin' | 'setup_pin';

export default function MerchantLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('cif');
  const [cif, setCif] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [merchantName, setMerchantName] = useState<string | null>(null);

  function resetError() {
    setError(null);
  }

  // Stap 1: CIF invoeren
  async function handleCifSubmit(e: React.FormEvent) {
    e.preventDefault();
    resetError();

    if (!/^\d{4,5}$/.test(cif)) {
      setError('CIF-nummer moet 4 of 5 cijfers zijn');
      return;
    }

    setLoading(true);
    const supabase = createClient();

    const { data, error } = await supabase.rpc('validate_merchant_cif', {
      p_cif: cif,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setMerchantName(data.full_name);
    setLoading(false);

    if (!data.has_pin) {
      setStep('setup_pin');
    } else {
      setStep('pin');
    }
  }

  // Stap 2a: PIN instellen (eerste keer)
  async function handleSetupPin(e: React.FormEvent) {
    e.preventDefault();
    resetError();

    if (!/^\d{4}$/.test(pin)) {
      setError('PIN moet 4 cijfers zijn');
      return;
    }
    if (pin !== confirmPin) {
      setError('PIN en bevestiging komen niet overeen');
      return;
    }

    setLoading(true);
    const supabase = createClient();

    const { error: setupError } = await supabase.rpc('setup_merchant_pin', {
      p_cif: cif,
      p_pin: pin,
    });

    if (setupError) {
      setError(setupError.message);
      setLoading(false);
      return;
    }

    await performLogin();
  }

  // Stap 2b: PIN verifiëren
  async function handleVerifyPin(e: React.FormEvent) {
    e.preventDefault();
    resetError();

    if (!/^\d{4}$/.test(pin)) {
      setError('PIN moet 4 cijfers zijn');
      return;
    }

    await performLogin();
  }

  // Gedeelde login-logica
  async function performLogin() {
    setLoading(true);
    setError(null);

    const supabase = createClient();

    // 1. Verifieer PIN via database
    const { error: verifyError } = await supabase.rpc('verify_merchant_pin', {
      p_cif: cif,
      p_pin: pin,
    });

    if (verifyError) {
      setError(verifyError.message);
      setLoading(false);
      setPin('');
      return;
    }

    // 2. Supabase Auth login
    const internalEmail = `${cif}@merchant.local`;
    const internalPassword = `${cif}-merchant-pwa-secret`;

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: internalEmail,
      password: internalPassword,
    });

    if (signInError) {
      if (signInError.message.includes('Invalid login credentials')) {
        const { error: signUpError } = await supabase.auth.signUp({
          email: internalEmail,
          password: internalPassword,
          options: {
            data: {
              role: 'merchant',
              cif_number: cif,
            },
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          setLoading(false);
          return;
        }
      } else {
        setError(signInError.message);
        setLoading(false);
        return;
      }
    }

    router.push('/merchant');
    router.refresh();
  }

  return (
    <PageTransition>
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#F4F4F2' }}>
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold" style={{ color: '#1A1F24' }}>
            Trustbank Amanah
          </h1>
          <p className="text-sm mt-1" style={{ color: '#A39B8B' }}>
            Merchant login
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-8">
          {/* Voortgangsindicator */}
          <div className="flex justify-center gap-2 mb-6">
            {(['cif', 'pin'] as const).map((s, i) => {
              const currentIdx = step === 'setup_pin' ? 1 : (['cif', 'pin'] as const).indexOf(step);
              const isActive = i <= currentIdx;
              return (
                <div
                  key={s}
                  className={`h-1.5 rounded-full flex-1 transition-colors ${
                    isActive ? 'bg-[#A39B8B]' : 'bg-[#E2DFD9]'
                  }`}
                />
              );
            })}
          </div>

          {/* Merchant naam na validatie */}
          {merchantName && step !== 'cif' && (
            <p className="text-center text-sm text-slate-600 mb-4">
              Welkom, <span className="font-semibold">{merchantName}</span>
            </p>
          )}

          {/* Error */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Stap 1: CIF */}
          {step === 'cif' && (
            <form onSubmit={handleCifSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  CIF-nummer
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={cif}
                  onChange={(e) => setCif(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  required
                  placeholder="10620"
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-lg font-mono tracking-wide focus:outline-none focus:ring-2 focus:ring-[#A39B8B]"
                  autoFocus
                />
                <p className="text-xs text-slate-500 mt-1">4 of 5 cijfers</p>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#1A1F24] text-white py-3 rounded-lg font-semibold hover:bg-[#2C333A] disabled:opacity-50 transition"
              >
                {loading ? 'Controleren...' : 'Volgende'}
              </button>
            </form>
          )}

          {/* Stap 2a: PIN instellen */}
          {step === 'setup_pin' && (
            <form onSubmit={handleSetupPin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Kies een 4-cijferige PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  required
                  placeholder="••••"
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-2xl text-center font-mono tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-[#A39B8B]"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Bevestig je PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  required
                  placeholder="••••"
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-2xl text-center font-mono tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-[#A39B8B]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#1A1F24] text-white py-3 rounded-lg font-semibold hover:bg-[#2C333A] disabled:opacity-50 transition"
              >
                {loading ? 'Bezig...' : 'PIN instellen en inloggen'}
              </button>
            </form>
          )}

          {/* Stap 2b: PIN verifiëren */}
          {step === 'pin' && (
            <form onSubmit={handleVerifyPin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Voer je 4-cijferige PIN in
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  required
                  placeholder="••••"
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg text-2xl text-center font-mono tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-[#A39B8B]"
                />
                <p className="text-xs text-slate-500 mt-1">
                  3 foutieve pogingen blokkeren je account voor 15 minuten.
                </p>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#1A1F24] text-white py-3 rounded-lg font-semibold hover:bg-[#2C333A] disabled:opacity-50 transition"
              >
                {loading ? 'Inloggen...' : 'Inloggen'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('cif');
                  setPin('');
                  setMerchantName(null);
                  resetError();
                }}
                className="w-full text-sm text-slate-500 hover:text-slate-700"
              >
                Opnieuw beginnen
              </button>
            </form>
          )}
        </div>

        {/* Link terug naar customer login */}
        <div className="mt-6 text-center">
          <Link
            href="/login"
            className="text-sm text-slate-500 hover:text-slate-700"
          >
            ← Ben je een klant? Log hier in
          </Link>
        </div>
      </div>
    </div>
    </PageTransition>
  );
}