import React, { useState } from 'react';
import { Settings, ChevronRight, PenTool, BookOpen, X, Library, FolderArchive, FolderOpen } from 'lucide-react';
import { ActiveModule, AppSettings, LibraryCategory } from '../types';
import { ShieldLogo } from './ShieldLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeDashboardProps {
  onSelectModule: (module: ActiveModule) => void;
  onOpenLibrary: (category?: LibraryCategory) => void;
  settings: AppSettings;
  onOpenSettings: (tab?: 'profil' | 'logo' | 'rules' | 'terms') => void;
  fontScale: number;
  onCycleFontScale: () => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  onSelectModule,
  onOpenLibrary,
  settings,
  onOpenSettings,
  fontScale,
  onCycleFontScale,
}) => {
  const [selectedDialogModule, setSelectedDialogModule] = useState<{
    id: ActiveModule;
    label: string;
    desc: string;
    libraryCat: LibraryCategory;
  } | null>(null);
  const [isArkibDialogOpen, setIsArkibDialogOpen] = useState(false);

  const agencyShort = (settings.agencyName || '').trim();
  const agencyFull = (settings.agencyFullName || '').trim();

  const menuItems: { id: ActiveModule; label: string; desc: string; libraryCat: LibraryCategory }[] = [
    {
      id: 'polima',
      label: 'Buku Poket Polima',
      desc: 'Catatan tugas harian berserta watermark PDRM',
      libraryCat: 'polima',
    },
    {
      id: 'formal',
      label: 'Laporan Formal',
      desc: agencyShort ? `Surat rasmi insiden & laporan dalaman ${agencyShort}` : 'Surat rasmi insiden & laporan dalaman',
      libraryCat: 'formal',
    },
    {
      id: 'police',
      label: 'Repot Polis',
      desc: agencyShort ? `Repot Polis Bantuan rasmi (Format PDRM / ${agencyShort})` : 'Repot Polis Bantuan rasmi (Format PDRM)',
      libraryCat: 'police',
    },
    {
      id: 'diary',
      label: 'Buku Station Diary',
      desc: 'Catatan Perharian Balai (POL. 40 / PTKPN)',
      libraryCat: 'diary',
    },
  ];

  const handleMenuItemClick = (item: (typeof menuItems)[0]) => {
    setSelectedDialogModule(item);
  };

  return (
    <div className="min-h-screen bg-white text-black flex flex-col justify-between py-6 px-4 max-w-md mx-auto relative select-none">
      {/* Top bar: Arkib (top-left, font +2), A+ & Tetapan (top-right, font +2) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2">
        <button
          onClick={() => setIsArkibDialogOpen(true)}
          type="button"
          className="flex items-center gap-1.5 text-base font-bold text-[#001B3A] bg-amber-50 hover:bg-amber-100 px-3.5 py-2 rounded-full transition-colors border border-[#FFD700] shadow-xs cursor-pointer"
        >
          <Library className="w-4 h-4 text-[#001B3A] shrink-0" />
          <span>Arkib</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onCycleFontScale}
            type="button"
            aria-label={`Besarkan saiz teks (${fontScale > 0 ? `+${fontScale}` : 'Asal'}, maksimum +4)`}
            title={fontScale > 0 ? `Saiz Teks +${fontScale} (Klik untuk ubah hingga +4 / Reset)` : 'Besarkan teks di setiap modul, layer & butang (+1 hingga +4)'}
            className={`flex items-center justify-center gap-0.5 text-base font-black px-3 py-2 rounded-full transition-all border shadow-xs cursor-pointer active:scale-95 ${
              fontScale > 0
                ? 'bg-[#001B3A] text-[#FFD700] border-[#FFD700] hover:bg-[#002652]'
                : 'bg-blue-50 text-[#001B3A] border-[#001B3A]/30 hover:bg-blue-100'
            }`}
          >
            <span>{fontScale > 0 ? `A+${fontScale}` : 'A+'}</span>
          </button>
          <button
            onClick={() => onOpenSettings('profil')}
            type="button"
            aria-label="Tetapan Profil, Logo dan T&C"
            className="flex items-center gap-1.5 text-base font-bold text-gray-800 hover:text-[#001B3A] bg-gray-100 hover:bg-gray-200 px-3.5 py-2 rounded-full transition-colors border border-gray-300 shadow-xs cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#001B3A] shrink-0" />
            <span>Tetapan</span>
          </button>
        </div>
      </div>

      {/* Butang Pasang Aplikasi PWA di bahagian atas kiri (disembunyikan secara automatik dalam mod standalone) */}
      <div className="flex justify-start mb-2 empty:hidden">
        <PWAInstallButton compact />
      </div>

      {/* Main Center Container */}
      <div className="flex-1 flex flex-col items-center justify-center space-y-8 my-auto">
        {/* KAD LOGO ATAS */}
        <div className="relative w-64 sm:w-72">
          {/* Card Box */}
          <div
            className="w-full bg-white flex flex-col items-center justify-center pt-8 pb-10 px-6 shadow-md transition-transform hover:scale-[1.01]"
            style={{
              borderRadius: '16px',
              border: '2.5px solid #001B3A',
            }}
          >
            <div className="flex items-center justify-center my-1">
              <ShieldLogo customLogoUrl={settings.customLogoUrl} size="lg" />
            </div>
          </div>

          {/* Lencana Berbentuk Pil Bertindih di Garisan Bawah Kad */}
          <div className="absolute left-1/2 -bottom-4 -translate-x-1/2 z-10 whitespace-nowrap">
            <div
              className="bg-[#FFD700] px-7 py-1.5 shadow-sm text-center font-black tracking-wider text-black text-xs sm:text-sm uppercase"
              style={{
                borderRadius: '9999px',
                border: '2px solid #000000',
              }}
            >
              POLIS BANTUAN{agencyShort ? ` ${agencyShort}` : ''}
            </div>
          </div>
        </div>

        {/* MENU NAVIGASI (GRID 2x2 BINGKAI RASMI) — Sentiasa boleh diakses dalam talian & luar talian */}
        <div className="w-full pt-1">
          <div className="w-full rounded-[24px] bg-[#041B38] p-2.5 border-2 border-[#C8B580] shadow-lg">
            <div className="grid grid-cols-2 gap-2.5 bg-white rounded-[18px]">
              {menuItems.map((item) => {
                return (
                  <button
                    key={item.id}
                    onClick={() => handleMenuItemClick(item)}
                    type="button"
                    className="group relative flex flex-col items-center justify-center text-center px-3 py-5 min-h-[134px] rounded-[14px] border-[1.8px] transition-all duration-150 active:scale-[0.97] cursor-pointer bg-[#041B38] hover:bg-[#07264D] border-[#C8B580]"
                  >

                    {/* Ikon Emas Tersuai Mengikut Modul */}
                    <div className="mb-2.5 flex items-center justify-center transition-transform duration-150 group-hover:scale-105">
                      {item.id === 'polima' && (
                        <svg viewBox="0 0 64 64" className="w-11 h-11" fill="none" aria-hidden="true">
                          {/* Buku Poket */}
                          <path
                            d="M14 11C14 8.8 15.8 7 18 7H41C43.2 7 45 8.8 45 11V44H18C15.8 44 14 45.8 14 48V11Z"
                            fill="#D6C285"
                          />
                          <path
                            d="M14 48C14 45.8 15.8 44 18 44H45V51H18C15.8 51 14 49.8 14 48Z"
                            stroke="#D6C285"
                            strokeWidth="2.8"
                            fill="#041B38"
                          />
                          <line x1="19" y1="11" x2="19" y2="43" stroke="#041B38" strokeWidth="2.2" />
                          {/* Label & baris pada kulit buku */}
                          <rect x="24" y="15" width="14" height="7" rx="1.2" fill="#041B38" />
                          <line x1="25" y1="27" x2="37" y2="27" stroke="#041B38" strokeWidth="2.4" strokeLinecap="round" />
                          <line x1="25" y1="32" x2="34" y2="32" stroke="#041B38" strokeWidth="2.4" strokeLinecap="round" />
                          {/* Penanda reben */}
                          <path d="M19 50V57L22.5 54.5L26 57V50" fill="#D6C285" />
                          {/* Pen menyerong */}
                          <g transform="translate(38, 17) rotate(28)">
                            <rect x="4" y="2" width="6.5" height="22" rx="1.8" fill="#D6C285" stroke="#041B38" strokeWidth="2" />
                            <path d="M4.5 24L7.25 30L10 24H4.5Z" fill="#D6C285" stroke="#041B38" strokeWidth="1.5" strokeLinejoin="round" />
                          </g>
                        </svg>
                      )}

                      {item.id === 'formal' && (
                        <svg viewBox="0 0 64 64" className="w-11 h-11" fill="none" aria-hidden="true">
                          {/* Kertas Dokumen */}
                          <path
                            d="M15 9C15 7.3 16.3 6 18 6H42C43.7 6 45 7.3 45 9V35"
                            stroke="#D6C285"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                          />
                          <path
                            d="M15 9V49C15 50.7 16.3 52 18 52H33"
                            stroke="#D6C285"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                          />
                          {/* Garis Teks Dokumen */}
                          <line x1="21" y1="15" x2="39" y2="15" stroke="#D6C285" strokeWidth="2.6" strokeLinecap="round" />
                          <line x1="21" y1="22" x2="39" y2="22" stroke="#D6C285" strokeWidth="2.6" strokeLinecap="round" />
                          <line x1="21" y1="29" x2="36" y2="29" stroke="#D6C285" strokeWidth="2.6" strokeLinecap="round" />
                          <line x1="21" y1="36" x2="31" y2="36" stroke="#D6C285" strokeWidth="2.6" strokeLinecap="round" />
                          <line x1="21" y1="43" x2="29" y2="43" stroke="#D6C285" strokeWidth="2.6" strokeLinecap="round" />
                          {/* Reben & Cop Mohor Rasmi */}
                          <path d="M39 46L36 57L41 54.5L44 57V47" stroke="#D6C285" strokeWidth="2.4" strokeLinejoin="round" />
                          <path d="M47 46L50 57L45 54.5L42 57V47" stroke="#D6C285" strokeWidth="2.4" strokeLinejoin="round" />
                          <circle cx="43" cy="39" r="9.5" fill="#041B38" stroke="#D6C285" strokeWidth="2.8" />
                          <path d="M39.2 39.2L41.8 41.8L47 36.6" stroke="#D6C285" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}

                      {item.id === 'police' && (
                        <svg viewBox="0 0 64 64" className="w-11 h-11" fill="none" aria-hidden="true">
                          {/* Dokumen Repot di Belakang */}
                          <path
                            d="M27 14V10C27 8.3 28.3 7 30 7H50C51.7 7 53 8.3 53 10V49C53 50.7 51.7 52 50 52H34"
                            stroke="#D6C285"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <line x1="34" y1="15" x2="47" y2="15" stroke="#D6C285" strokeWidth="2.4" strokeLinecap="round" />
                          <line x1="38" y1="22" x2="47" y2="22" stroke="#D6C285" strokeWidth="2.4" strokeLinecap="round" />
                          <line x1="40" y1="29" x2="47" y2="29" stroke="#D6C285" strokeWidth="2.4" strokeLinecap="round" />
                          <line x1="40" y1="36" x2="47" y2="36" stroke="#D6C285" strokeWidth="2.4" strokeLinecap="round" />
                          <line x1="37" y1="43" x2="47" y2="43" stroke="#D6C285" strokeWidth="2.4" strokeLinecap="round" />
                          {/* Perisai Polis di Hadapan */}
                          <path
                            d="M24.5 16L11 21.5V34.5C11 44 17 50.8 24.5 54C32 50.8 38 44 38 34.5V21.5L24.5 16Z"
                            fill="#041B38"
                            stroke="#D6C285"
                            strokeWidth="2.8"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M24.5 20.5L15 24.4V34.3C15 41.3 19.3 46.5 24.5 49C29.7 46.5 34 41.3 34 34.3V24.4L24.5 20.5Z"
                            stroke="#D6C285"
                            strokeWidth="1.4"
                            strokeLinejoin="round"
                          />
                          {/* Bintang di Tengah Perisai */}
                          <path
                            d="M24.5 27L26.5 31.2L31.1 31.8L27.7 35L28.6 39.6L24.5 37.4L20.4 39.6L21.3 35L17.9 31.8L22.5 31.2L24.5 27Z"
                            fill="#D6C285"
                          />
                        </svg>
                      )}

                      {item.id === 'diary' && (
                        <svg viewBox="0 0 64 64" className="w-11 h-11" fill="none" aria-hidden="true">
                          {/* Buku Station Diary */}
                          <path
                            d="M11 12C11 9.8 12.8 8 15 8H36C38.2 8 40 9.8 40 12V45H15C12.8 45 11 46.8 11 49V12Z"
                            stroke="#D6C285"
                            strokeWidth="2.7"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M11 49C11 46.8 12.8 45 15 45H35V52H15C12.8 52 11 50.8 11 49Z"
                            stroke="#D6C285"
                            strokeWidth="2.6"
                            strokeLinejoin="round"
                          />
                          <line x1="16.5" y1="9" x2="16.5" y2="44.5" stroke="#D6C285" strokeWidth="2.2" />
                          <rect x="21.5" y="16" width="12.5" height="6.5" rx="1" stroke="#D6C285" strokeWidth="2.2" />
                          <line x1="22" y1="28.5" x2="33.5" y2="28.5" stroke="#D6C285" strokeWidth="2.2" strokeLinecap="round" />
                          {/* Penanda Reben */}
                          <path d="M16 52V57.5L19 55.2L22 57.5V52" stroke="#D6C285" strokeWidth="2.2" strokeLinejoin="round" />
                          {/* Pena Bulu & Botol Dakwat */}
                          <path
                            d="M44 37C44 26 49 17 55 13C55.5 22 51.5 30 45.5 37"
                            fill="#D6C285"
                            stroke="#041B38"
                            strokeWidth="1.2"
                          />
                          <path d="M44.5 38L49 23" stroke="#041B38" strokeWidth="1.8" strokeLinecap="round" />
                          <rect x="40" y="37" width="9" height="4" rx="1" fill="#041B38" stroke="#D6C285" strokeWidth="2.2" />
                          <path
                            d="M38 43C38 41.8 39 41 40.5 41H48.5C50 41 51 41.8 51 43L52.5 51C52.8 52.5 51.6 54 50 54H39C37.4 54 36.2 52.5 36.5 51L38 43Z"
                            fill="#041B38"
                            stroke="#D6C285"
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                          />
                          <rect x="40.5" y="45.5" width="8" height="4.5" rx="0.8" fill="#D6C285" />
                        </svg>
                      )}
                    </div>

                    <span className="text-white font-bold text-sm sm:text-[15px] leading-snug tracking-tight px-2">
                      {item.label}
                    </span>

                    <ChevronRight className="w-4 h-4 text-[#C8B580] absolute right-2 top-1/2 -translate-y-1/2 opacity-85 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Butang CTA Pastel: Buka Direktori Pejabat */}
          <div className="mt-4">
            <a
              href="https://pejabat.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2.5 px-6 py-3 rounded-[10px] bg-[#E0F2FE] hover:bg-[#BAE6FD] active:bg-[#A5DCFC] active:scale-[0.98] border border-[#BAE6FD] text-[#001F3F] font-[Arial,system-ui,-apple-system,sans-serif] font-semibold text-[15.5px] leading-snug shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer no-underline"
            >
              <FolderOpen className="w-5 h-5 text-[#001F3F] shrink-0" aria-hidden="true" />
              <span>Buka Direktori Pejabat</span>
            </a>
          </div>
        </div>
      </div>

      {/* DIALOG BOX PERTANYAAN: "TULIS" DAN "BACA" */}
      {selectedDialogModule && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm border-2 border-[#001B3A] shadow-2xl overflow-hidden animate-fadeIn">
            <div className="bg-[#001B3A] text-white p-4 flex items-center justify-between border-b-2 border-[#FFD700]">
              <div className="flex items-center gap-2">
                <ShieldLogo size="sm" customLogoUrl={settings.customLogoUrl} />
                <h3 className="text-sm font-black tracking-wide">
                  {selectedDialogModule.label}
                </h3>
              </div>
              <button
                onClick={() => setSelectedDialogModule(null)}
                type="button"
                className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 text-center space-y-4">
              <p className="text-xs sm:text-sm text-gray-700">
                Sila pilih tindakan untuk <strong>{selectedDialogModule.label}</strong>:
              </p>

              <div className="grid grid-cols-2 gap-3 pt-1">
                {/* Butang 1: TULIS */}
                <button
                  type="button"
                  onClick={() => {
                    const mod = selectedDialogModule.id;
                    setSelectedDialogModule(null);
                    onSelectModule(mod);
                  }}
                  className="flex flex-col items-center justify-center p-4 rounded-xl bg-[#001B3A] text-white hover:bg-[#002652] active:scale-[0.97] transition-all border-2 border-[#FFD700] shadow-sm cursor-pointer group"
                >
                  <div className="w-10 h-10 rounded-full bg-[#FFD700] text-[#001B3A] flex items-center justify-center mb-2 shadow-xs group-hover:scale-110 transition-transform">
                    <PenTool className="w-5 h-5 text-[#001B3A]" />
                  </div>
                  <span className="font-black text-sm tracking-wide">Tulis</span>
                  <span className="text-[10px] text-gray-300 mt-0.5">Isi Borang Baru</span>
                </button>

                {/* Butang 2: BACA */}
                <button
                  type="button"
                  onClick={() => {
                    const cat = selectedDialogModule.libraryCat;
                    setSelectedDialogModule(null);
                    onOpenLibrary(cat);
                  }}
                  className="flex flex-col items-center justify-center p-4 rounded-xl bg-amber-50 text-[#001B3A] hover:bg-amber-100 active:scale-[0.97] transition-all border-2 border-[#001B3A] shadow-sm cursor-pointer group"
                >
                  <div className="w-10 h-10 rounded-full bg-[#001B3A] text-[#FFD700] flex items-center justify-center mb-2 shadow-xs group-hover:scale-110 transition-transform">
                    <BookOpen className="w-5 h-5 text-[#FFD700]" />
                  </div>
                  <span className="font-black text-sm tracking-wide">Baca</span>
                  <span className="text-[10px] text-gray-600 mt-0.5">Arkib Tersimpan</span>
                </button>
              </div>
            </div>

            <div className="bg-gray-50 px-4 py-2.5 border-t border-gray-100 text-center">
              <button
                type="button"
                onClick={() => setSelectedDialogModule(null)}
                className="text-xs text-gray-500 hover:text-gray-800 font-semibold"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIALOG BOX MENU ARKIB: "BACA YANG DISIMPAN" DAN "PERPUSTAKAAN" */}
      {isArkibDialogOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm border-2 border-[#001B3A] shadow-2xl overflow-hidden animate-fadeIn">
            <div className="bg-[#001B3A] text-white p-4 flex items-center justify-between border-b-2 border-[#FFD700]">
              <div className="flex items-center gap-2">
                <Library className="w-5 h-5 text-[#FFD700]" />
                <h3 className="text-sm font-black tracking-wide uppercase">
                  Pilihan Menu Arkib
                </h3>
              </div>
              <button
                onClick={() => setIsArkibDialogOpen(false)}
                type="button"
                className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 text-center space-y-4">
              <p className="text-xs sm:text-sm text-gray-700">
                Sila pilih ruangan yang ingin dibuka:
              </p>

              <div className="grid grid-cols-2 gap-3 pt-1">
                {/* Butang 1: Baca Yang Disimpan (Perpustakaan & Arkib Dokumen) */}
                <button
                  type="button"
                  onClick={() => {
                    setIsArkibDialogOpen(false);
                    onOpenLibrary();
                  }}
                  className="flex flex-col items-center justify-center p-4 rounded-xl bg-[#001B3A] text-white hover:bg-[#002652] active:scale-[0.97] transition-all border-2 border-[#FFD700] shadow-sm cursor-pointer group"
                >
                  <div className="w-11 h-11 rounded-full bg-[#FFD700] text-[#001B3A] flex items-center justify-center mb-2.5 shadow-xs group-hover:scale-110 transition-transform">
                    <FolderArchive className="w-5 h-5 text-[#001B3A]" />
                  </div>
                  <span className="font-black text-xs sm:text-sm tracking-wide leading-tight">
                    Baca Yang Disimpan
                  </span>
                  <span className="text-[10px] text-gray-300 mt-1">
                    Perpustakaan &amp; Arkib Dokumen
                  </span>
                </button>

                {/* Butang 2: Perpustakaan (Layer Baharu 10 Buku) */}
                <button
                  type="button"
                  onClick={() => {
                    setIsArkibDialogOpen(false);
                    onSelectModule('perpustakaan');
                  }}
                  className="flex flex-col items-center justify-center p-4 rounded-xl bg-amber-50 text-[#001B3A] hover:bg-amber-100 active:scale-[0.97] transition-all border-2 border-[#001B3A] shadow-sm cursor-pointer group"
                >
                  <div className="w-11 h-11 rounded-full bg-[#001B3A] text-[#FFD700] flex items-center justify-center mb-2.5 shadow-xs group-hover:scale-110 transition-transform">
                    <BookOpen className="w-5 h-5 text-[#FFD700]" />
                  </div>
                  <span className="font-black text-xs sm:text-sm tracking-wide leading-tight">
                    Perpustakaan
                  </span>
                  <span className="text-[10px] text-gray-600 mt-1">
                    Rak 10 Buku Rujukan
                  </span>
                </button>
              </div>
            </div>

            <div className="bg-gray-50 px-4 py-2.5 border-t border-gray-100 text-center">
              <button
                type="button"
                onClick={() => setIsArkibDialogOpen(false)}
                className="text-xs text-gray-500 hover:text-gray-800 font-semibold cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer Branding */}
      <div className="pt-4 text-center text-xs text-gray-500 border-t border-gray-100 mt-4">
        <p className="font-bold text-[#001B3A]">
          {agencyFull
            ? `${agencyFull}${agencyShort ? ` (${agencyShort})` : ''}`
            : agencyShort
              ? `Polis Bantuan ${agencyShort}`
              : 'Polis Bantuan'}
        </p>
        <p className="text-[11px] text-gray-400">
          Pejabat Keselamatan &amp; Polis Bantuan · Versi 1.2
        </p>
      </div>
    </div>
  );
};
