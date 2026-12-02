'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

interface Html5QrcodeInstance {
  stop: () => Promise<void>;
  clear: () => void;
}

interface ScanResult {
  scan_id: string;
  reference: string;
  // Customer-velden
  customer_id?: string;
  customer_name?: string | null;
  account_number?: string | null;
  // Merchant-velden
  merchant_id?: string;
  merchant_name?: string | null;
  cif_number?: string | null;
  // Gedeelde velden
  srd_amount: number;
  points_redeemed: number;
  previous_balance: number;
  new_balance: number;
  status: string;
}

export default function BankScanClient() {
  const [manualToken, setManualToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const scannerRef = useRef<Html5QrcodeInstance | null>(null);
  const scannerContainerId = 'bank-qr-reader';

  async function handleToken(token: string) {
    if (loading) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const supabase = createClient();

      // Probeer eerst customer-QR
      const customerResult = await supabase.rpc('bank_scan_qr', {
        p_token: token,
      });
      let data = customerResult.data;
      const rpcError = customerResult.error;

      // Als het een merchant-QR is, probeer de merchant-versie
      if (rpcError && rpcError.message.includes('geen customer-QR')) {
        const merchantResult = await supabase.rpc('bank_scan_merchant_qr', {
          p_token: token,
        });

        if (merchantResult.error) {
          throw new Error(merchantResult.error.message);
        }
        data = merchantResult.data;
      } else if (rpcError) {
        throw new Error(rpcError.message);
      }

      if (scannerRef.current) {
        try {
          await scannerRef.current.stop();
          scannerRef.current.clear();
        } catch {
          // negeren
        }
        setCameraActive(false);
      }

      setResult(data as ScanResult);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Onbekende fout';
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function startCamera() {
    setError(null);
    setCameraActive(true);

    const { Html5Qrcode } = await import('html5-qrcode');

    try {
      const scanner = new Html5Qrcode(scannerContainerId);
      scannerRef.current = scanner as unknown as Html5QrcodeInstance;

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => handleToken(decodedText),
        () => {}
      );
    } catch {
      setError(
        'Camera kon niet worden gestart. Controleer toestemmingen of voer de code handmatig in.'
      );
      setCameraActive(false);
    }
  }

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        try {
          scannerRef.current.stop();
        } catch {
          // negeren
        }
      }
    };
  }, []);

  // Bepaal of het een customer of merchant is
  const isMerchant = result?.merchant_id !== undefined;
  const displayName = isMerchant
    ? result?.merchant_name ?? 'Onbekende merchant'
    : result?.customer_name ?? 'Onbekende klant';
  const displayIdentifier = isMerchant
    ? result?.cif_number
      ? `CIF: ${result.cif_number}`
      : null
    : result?.account_number
      ? `${result.account_number.slice(0, 6)} •••• •••• ${result.account_number.slice(-4)}`
      : null;

  return (
    <div className="min-h-screen bg-slate-50">
      <header
        className="sticky top-0 z-10"
        style={{ backgroundColor: '#0A1F44' }}
      >
        <div className="max-w-md mx-auto px-4 py-3 flex items-center gap-3">
          <Link
            href="/bank"
            className="text-sm text-white/80 hover:text-white"
          >
            ← Terug
          </Link>
          <p className="text-sm font-semibold text-white">Scan QR</p>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Succes-scherm */}
        {result && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-3xl">✓</span>
              </div>
              <h2
                className="text-xl font-bold mb-1"
                style={{ color: '#0A1F44' }}
              >
                Uitbetaling geregistreerd
              </h2>
              <p className="text-xs text-slate-500">
                Referentie: {result.reference}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {isMerchant ? 'Merchant' : 'Klant'} QR gescand
              </p>
            </div>

            <div className="bg-slate-50 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {isMerchant ? 'Merchant' : 'Klant'}
                </span>
                <span className="font-medium" style={{ color: '#0A1F44' }}>
                  {displayName}
                </span>
              </div>
              {displayIdentifier && (
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    {isMerchant ? 'CIF' : 'Rekening'}
                  </span>
                  <span
                    className="font-mono text-xs"
                    style={{ color: '#0A1F44' }}
                  >
                    {displayIdentifier}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Saldo vóór</span>
                <span className="font-medium" style={{ color: '#0A1F44' }}>
                  {result.previous_balance.toFixed(2)} pt
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Uitbetaald</span>
                <span className="font-medium text-red-600">
                  -{result.points_redeemed.toFixed(2)} pt
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="text-slate-500">SRD bedrag</span>
                <span className="font-bold text-green-600">
                  SRD {result.srd_amount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Nieuw saldo</span>
                <span className="font-medium" style={{ color: '#0A1F44' }}>
                  {result.new_balance.toFixed(2)} pt
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setResult(null);
                setManualToken('');
              }}
              className="w-full text-white py-3 rounded-lg font-semibold"
              style={{ backgroundColor: '#0A1F44' }}
            >
              Nog een QR scannen
            </button>
            <Link
              href="/bank"
              className="block w-full text-center py-3 rounded-lg font-medium text-slate-600 hover:bg-slate-100"
            >
              Terug naar dashboard
            </Link>
          </div>
        )}

        {/* Scanner / handmatige invoer */}
        {!result && (
          <>
            {!cameraActive && (
              <button
                onClick={startCamera}
                className="w-full text-white py-3.5 rounded-xl font-semibold mb-4"
                style={{ backgroundColor: '#0A1F44' }}
              >
                📷 Camera starten
              </button>
            )}

            {cameraActive && (
              <div className="mb-4 rounded-2xl overflow-hidden border border-slate-200 bg-black">
                <div id={scannerContainerId} className="w-full" />
              </div>
            )}

            {loading && (
              <p className="text-center text-sm text-slate-500 mb-4">
                QR valideren en saldo afboeken...
              </p>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <p
                className="text-sm font-medium mb-2"
                style={{ color: '#0A1F44' }}
              >
                Of voer de QR-code handmatig in
              </p>
              <p className="text-xs text-slate-500 mb-3">
                Handig als de camera niet werkt of in een testomgeving.
              </p>
              <textarea
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value.trim())}
                placeholder="Plak hier de token van de klant of merchant"
                rows={3}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-slate-900 mb-3"
              />
              <button
                onClick={() => handleToken(manualToken)}
                disabled={loading || !manualToken.trim()}
                className="w-full text-white py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50"
                style={{ backgroundColor: '#0A1F44' }}
              >
                {loading ? 'Bezig...' : 'Token valideren'}
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}