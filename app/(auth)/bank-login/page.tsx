'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function BankLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    // Controleer of het een bank_admin is
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError('Sessie niet geldig');
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'bank_admin') {
      await supabase.auth.signOut();
      setError('Dit account heeft geen bank-rechten.');
      setLoading(false);
      return;
    }

    router.push('/bank');
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: '#F4F4F2' }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold" style={{ color: '#1A1F24' }}>
            Trustbank Amanah
          </h1>
          <p className="text-sm mt-1" style={{ color: '#A39B8B' }}>
            Bank login
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h2 className="text-lg font-bold text-center mb-6" style={{ color: '#1A1F24' }}>
            Bank-medewerker login
          </h2>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                E-mail
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="medewerker@trustbank.sr"
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A39B8B]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Wachtwoord
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#A39B8B]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1A1F24] text-white py-3 rounded-lg font-semibold hover:bg-[#2C333A] disabled:opacity-50 transition"
            >
              {loading ? 'Inloggen...' : 'Inloggen'}
            </button>
          </form>

          <p className="text-xs text-slate-400 text-center mt-6">
            Alleen voor Trustbank Amanah medewerkers.
          </p>
        </div>

        {/* Links naar andere logins */}
        {/* <div className="mt-6 text-center space-y-2">
          <Link
            href="/login"
            className="block text-sm text-slate-500 hover:text-slate-700"
          >
            ← Ben je een klant? Log hier in
          </Link>
          <Link
            href="/merchant-login"
            className="block text-sm text-slate-500 hover:text-slate-700"
          >
            ← Ben je een merchant? Log hier in
          </Link>
        </div> */}
      </div>
    </div>
  );
}