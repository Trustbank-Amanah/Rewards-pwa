'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import QRCode from 'qrcode';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function QRModal({ open, onClose }: Props) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const generateQR = useCallback(async () => {
    setLoading(true);
    setError(null);
    setQrDataUrl(null);
    setSecondsLeft(0);

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      const res = await fetch('/api/qr-session', { method: 'POST' });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error ?? 'Kon QR niet genereren');

      const dataUrl = await QRCode.toDataURL(data.token, {
        width: 512,
        margin: 2,
        color: { dark: '#1A1F24', light: '#FFFFFF' },
      });

      setQrDataUrl(dataUrl);

      const expiresAt = new Date(data.expires_at).getTime();
      const initialSeconds = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setSecondsLeft(initialSeconds);

      // Start countdown
      let remaining = initialSeconds;
      timerRef.current = setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = null;
          setQrDataUrl(null);
          setSecondsLeft(0);
        } else {
          setSecondsLeft(remaining);
        }
      }, 1000);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Onbekende fout';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Open: genereer automatisch (via een microtask om setState-in-effect te vermijden)
  useEffect(() => {
    if (!open) return;
    const timeout = setTimeout(() => {
      generateQR();
    }, 0);
    return () => {
      clearTimeout(timeout);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [open, generateQR]);

  // Sluit bij escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center mb-4">
          <h2 className="text-lg font-bold" style={{ color: '#1A1F24' }}>
            Toon deze QR aan de bank
          </h2>
          <p className="text-xs text-[#6B6F75] mt-1">De code verloopt automatisch</p>
        </div>

        {loading && (
          <div className="aspect-square flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-200 border-t-slate-900" />
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {qrDataUrl && secondsLeft > 0 && (
          <div className="text-center">
            <div className="relative w-full aspect-square mx-auto">
              <Image
                src={qrDataUrl}
                alt="QR code"
                fill
                unoptimized
                className="rounded-xl object-contain"
              />
            </div>
            <p className="text-sm font-semibold text-amber-600 mt-3">
              {secondsLeft}s resterend
            </p>
          </div>
        )}

        {!qrDataUrl && !loading && !error && (
          <div className="text-center py-8">
            <p className="text-sm text-[#6B6F75]">QR verlopen</p>
            <button
              onClick={generateQR}
              className="mt-3 bg-[#1A1F24] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#2C333A]"
            >
              Nieuwe QR genereren
            </button>
          </div>
        )}

        <div className="mt-4 space-y-2">
          {qrDataUrl && secondsLeft > 0 && (
            <button
              onClick={generateQR}
              disabled={loading}
              className="w-full border border-slate-300 text-slate-700 py-2 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
            >
              Vernieuwen
            </button>
          )}
          <button
            onClick={onClose}
            className="w-full text-[#6B6F75] py-2 text-sm hover:text-slate-700"
          >
            Sluiten
          </button>
        </div>
      </div>
    </div>
  );
}