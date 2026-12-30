import React, { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';

interface SplashScreenProps {
  onFinish: () => void;
  agencyShort?: string;
}

const PRIMARY_SPLASH_ICON = '/app-icon.png';
const FALLBACK_SPLASH_ICON =
  '/assets/aistudio/Screenshot_2026-11-13-17-04-14-116_com.webapp.apreport-edit_2d0ecde6.jpg';

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish, agencyShort }) => {
  const [imgSrc, setImgSrc] = useState<string>(PRIMARY_SPLASH_ICON);
  const [imgFailed, setImgFailed] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [progress, setProgress] = useState(14);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const p1 = window.setTimeout(() => setProgress(58), 180);
    const p2 = window.setTimeout(() => setProgress(100), prefersReducedMotion ? 500 : 1450);

    const exitTimer = window.setTimeout(() => {
      setIsExiting(true);
    }, prefersReducedMotion ? 700 : 1950);

    const doneTimer = window.setTimeout(() => {
      onFinish();
    }, prefersReducedMotion ? 950 : 2350);

    return () => {
      window.clearTimeout(p1);
      window.clearTimeout(p2);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onFinish]);

  const handleDismiss = () => {
    if (isExiting) return;
    setIsExiting(true);
    window.setTimeout(() => {
      onFinish();
    }, 280);
  };

  const handleImgError = () => {
    if (imgSrc === PRIMARY_SPLASH_ICON) {
      setImgSrc(FALLBACK_SPLASH_ICON);
    } else {
      setImgFailed(true);
    }
  };

  const cleanAgency = (agencyShort || '').trim();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Skrin Percikan PBreport Polis Bantuan"
      onClick={handleDismiss}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          handleDismiss();
        }
      }}
      tabIndex={0}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between px-6 py-10 select-none cursor-pointer outline-none transition-all duration-400 ${
        isExiting ? 'opacity-0 scale-[1.02]' : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #0F294D 0%, #070E1A 58%, #03070F 100%)',
      }}
    >
      {/* Top Safe Area Spacer */}
      <div className="h-6" aria-hidden="true" />

      {/* Center Emblem & Brand Block */}
      <div className="flex flex-col items-center text-center max-w-sm w-full">
        <div className="relative flex items-center justify-center mb-6">
          {/* Subtle Ambient Dual Halo matching the shield's cyan & gold glow */}
          <div
            aria-hidden="true"
            className="absolute -inset-6 rounded-full opacity-45 blur-2xl pointer-events-none"
            style={{
              background:
                'linear-gradient(120deg, rgba(56, 189, 248, 0.45) 0%, rgba(250, 204, 21, 0.4) 100%)',
            }}
          />

          <div className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-[28px] overflow-hidden bg-[#070E1A] ring-1 ring-[#FACC15]/30 shadow-[0_24px_60px_rgba(0,0,0,0.75)] flex items-center justify-center">
            {!imgFailed ? (
              <img
                src={imgSrc}
                alt="Ikon Rasmi Polis Bantuan Pembantu Keselamatan"
                referrerPolicy="no-referrer"
                onError={handleImgError}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 p-6 text-[#FACC15]">
                <Shield className="w-20 h-20 stroke-[1.75]" aria-hidden="true" />
                <span className="text-sm font-bold tracking-wide text-white">
                  Polis Bantuan
                </span>
              </div>
            )}
          </div>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white [text-wrap:balance]">
          PBreport
        </h1>

        <p className="mt-2 text-sm sm:text-base font-semibold text-[#FACC15] tracking-wide">
          {cleanAgency
            ? `Polis Bantuan ${cleanAgency} · Pembantu Keselamatan`
            : 'Polis Bantuan · Pembantu Keselamatan'}
        </p>

        <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-xs leading-relaxed">
          Sistem Pengurusan Buku Poket Polima, Laporan Formal, Repot Polis &amp; Station Diary
        </p>
      </div>

      {/* Bottom Progress Indicator & Skip Hint */}
      <div className="w-full max-w-xs flex flex-col items-center gap-3">
        <div
          className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Kemajuan pemuatan aplikasi"
        >
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #38BDF8 0%, #FACC15 100%)',
            }}
          />
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <span>Memuatkan sistem rekod</span>
          <span aria-hidden="true">&middot;</span>
          <span className="text-slate-300 font-medium">Ketik untuk teruskan</span>
        </div>
      </div>
    </div>
  );
};
