import React, { useState } from 'react';
import { Download, X, Smartphone, MoreVertical, Monitor } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isChromeOS, install } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  // Sembunyikan butang secara automatik jika aplikasi sudah dipasang atau dalam mod standalone
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        // Pengguna tutup dialog atau prompt tidak tersedia semula — tiada ralat
      }
      return;
    }
    // Pelayar tidak menyokong / belum mencetuskan beforeinstallprompt (cth: ChromeOS 103, iOS Safari, Firefox)
    setShowInstallGuide(true);
  };

  return (
    <>
      <button
        onClick={handleInstallClick}
        type="button"
        aria-label="Pasang Aplikasi PBreport ke peranti"
        className={`inline-flex items-center justify-center gap-2 rounded-full bg-[#001F3F] hover:bg-[#003060] active:scale-[0.97] text-white font-semibold shadow-sm hover:shadow-md transition-all duration-200 border border-[#001F3F] cursor-pointer ${
          compact ? 'px-3.5 py-1.5 text-xs sm:text-sm' : 'px-4 py-2 text-sm'
        }`}
      >
        <Download className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
        <span>Pasang Aplikasi</span>
      </button>

      {showInstallGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border-2 border-[#001F3F] shadow-2xl overflow-hidden">
            <div className="bg-[#001F3F] text-white px-4 py-3.5 flex items-center justify-between border-b-2 border-[#FFD700]">
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4 text-[#FFD700] shrink-0" aria-hidden="true" />
                <h3 id="pwa-install-guide-title" className="text-sm font-black tracking-wide">
                  Panduan Pasang Aplikasi
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                aria-label="Tutup panduan pemasangan"
                className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm text-gray-800 leading-relaxed">
              {isIOS ? (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-[#001F3F]">
                    <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>iPhone / iPad (Safari)</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 text-gray-700">
                    <li>
                      Tekan butang <strong>Kongsi (Share)</strong> di bar bawah pelayar Safari.
                    </li>
                    <li>
                      Tatal ke bawah dan pilih <strong>Tambah ke Skrin Utama (Add to Home Screen)</strong>.
                    </li>
                    <li>
                      Tekan <strong>Tambah (Add)</strong> untuk memasang aplikasi PBreport.
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-bold text-[#001F3F]">
                    {isChromeOS ? (
                      <Monitor className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <MoreVertical className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {isChromeOS
                        ? 'ChromeOS / Pelayar Chrome'
                        : 'Chrome / Edge / ChromeOS / Android'}
                    </span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 text-gray-700">
                    <li>
                      Tekan butang <strong>Menu (⋮)</strong> di penjuru atas kanan pelayar anda.
                    </li>
                    <li>
                      Pilih <strong>Pasang aplikasi (Install app)</strong> atau{' '}
                      <strong>Tambah ke skrin utama (Add to Home screen)</strong>.
                    </li>
                    <li>
                      Sahkan dengan menekan <strong>Pasang (Install)</strong> untuk membuka PBreport
                      dalam mod aplikasi penuh tanpa bar pelayar.
                    </li>
                  </ol>

                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
                    <strong>Tip:</strong> Pada komputer desktop atau Chromebook (termasuk ChromeOS
                    103), anda juga boleh menekan ikon <strong>pasang</strong> di hujung kanan bar
                    alamat pelayar jika tersedia.
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="w-full rounded-xl bg-[#001F3F] text-white py-2.5 text-sm font-bold hover:bg-[#003060] transition-colors border border-[#FFD700] cursor-pointer"
              >
                Faham &amp; Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
