import React, { useState } from 'react';
import { AlertTriangle, ShieldAlert, Check } from 'lucide-react';

interface OnboardingModalProps {
  isOpen: boolean;
  onConfirm: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ isOpen, onConfirm }) => {
  const [checkAgeRole, setCheckAgeRole] = useState(false);
  const [checkNoCrime, setCheckNoCrime] = useState(false);
  const [cancelWarning, setCancelWarning] = useState<string | null>(null);

  if (!isOpen) return null;

  const isConfirmed = checkAgeRole && checkNoCrime;

  const handleCancel = () => {
    setCancelWarning(
      'Akses Terhad: Anda WAJIB membaca, memahami serta menandakan kedua-dua persetujuan di bawah untuk menggunakan aplikasi PBreport.'
    );
  };

  const handleContinue = () => {
    if (!isConfirmed) return;
    onConfirm();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-xs select-none">
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-gray-300 overflow-hidden flex flex-col animate-fadeIn"
        style={{ fontFamily: 'Arial, sans-serif' }}
      >
        {/* Modal Top Header Bar */}
        <div className="bg-[#001B3A] text-white px-5 py-3.5 flex items-center justify-between border-b-2 border-[#FFD700]">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-[#FFD700] shrink-0" />
            <div>
              <h2 className="font-black text-sm tracking-wide uppercase">
                PBreport &middot; Pengesahan Permulaan
              </h2>
              <p className="text-[11px] text-gray-300">
                Peringatan &amp; Amaran Undang-Undang Rasmi
              </p>
            </div>
          </div>
          <span className="text-[10px] font-black tracking-wider uppercase bg-[#D32F2F] text-white px-2 py-0.5 rounded">
            Wajib
          </span>
        </div>

        {/* 1. Bahagian Atas (Boleh Skrol / Scrollable Container: max-h-[55vh] overflow-y-auto) */}
        <div
          className="p-5 sm:p-6 overflow-y-auto text-black space-y-4"
          style={{ maxHeight: '55vh' }}
        >
          {/* Peringatan Section */}
          <div className="space-y-2">
            <h3
              className="text-lg font-black tracking-wide uppercase flex items-center gap-2"
              style={{ color: '#D32F2F' }}
            >
              <AlertTriangle className="w-5 h-5 shrink-0" style={{ color: '#D32F2F' }} />
              <span>Peringatan</span>
            </h3>

            <p className="text-sm font-bold text-black leading-relaxed">
              Anda dinasihatkan menghubungi Pusat Kawalan Malaysia di talian 03-2266 3333 / 03-2031 9999, 999 atau Balai Polis berhampiran. Bagi Kes-kes Kecemasan seperti berikut :
            </p>

            <ol className="list-decimal list-outside pl-5 space-y-1.5 text-sm text-black leading-snug">
              <li>Kes yang MEMERLUKAN tindakan segera Polis;</li>
              <li>Kes yang sedang berlaku;</li>
              <li>Saspek masih berada di tempat kejadian atau berhampiran;</li>
              <li>Nyawa seseorang sedang terancam;</li>
              <li>Kes orang hilang;</li>
              <li>Bukti fizikal (termasuk darah, cap jari atau apa-apa barang) yang ditinggalkan di tempat kejadian jenayah; atau</li>
              <li>Sekiranya pihak berkenaan memerlukan pengesahan laporan polis, anda perlu mendapatkan tandatangan pegawai/Ketua Polis Balai di balai berkenaan.</li>
            </ol>
          </div>

          <div className="border-t border-gray-200 pt-3"></div>

          {/* Amaran Section */}
          <div className="space-y-2.5">
            <h3
              className="text-lg font-black tracking-wide uppercase flex items-center gap-2"
              style={{ color: '#D32F2F' }}
            >
              <AlertTriangle className="w-5 h-5 shrink-0" style={{ color: '#D32F2F' }} />
              <span>Amaran</span>
            </h3>

            <ul className="space-y-3 text-sm text-black leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="text-base font-black leading-none mt-1">&bull;</span>
                <div>
                  <strong className="font-bold text-black">
                    Seksyen 182, Kanun Keseksaan (Akta 574). Memberi maklumat palsu.
                  </strong>{' '}
                  Membawa hukuman maksimum 6 bulan penjara, atau denda yang boleh sampai dua ribu ringgit (RM2,000.00), atau kedua-duanya sekali.
                </div>
              </li>

              <li className="flex items-start gap-2">
                <span className="text-base font-black leading-none mt-1">&bull;</span>
                <div>
                  <strong className="font-bold text-black">
                    Seksyen 233, Akta Komunikasi dan Multimedia 1998. Menggunakan kemudahan rangkaian untuk menghantar apa-apa komen, permintaan, cadangan atau komunikasi yang palsu
                  </strong>
                  <p className="mt-1">
                    Membawa hukuman maksimum 1 tahun penjara, atau denda yang boleh sampai lima puluh ribu ringgit (RM50,000.00), atau kedua-duanya sekali dan boleh didenda selanjutnya satu ribu ringgit bagi setiap hari kesalahan itu diteruskan selepas disabitkan kesalahan
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* 2. Bahagian Bawah (Statik / Fixed Footer) */}
        <div className="border-t border-gray-300 p-4 sm:p-5 bg-gray-50 space-y-3.5 shrink-0">
          {/* Warning notice if user clicked Batal */}
          {cancelWarning && (
            <div className="p-2.5 bg-red-100 border border-red-300 text-red-900 rounded-lg text-xs font-bold leading-snug animate-fadeIn">
              {cancelWarning}
            </div>
          )}

          {/* Two Required Checkboxes */}
          <div className="space-y-2.5">
            {/* Checkbox 1 */}
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={checkAgeRole}
                onChange={(e) => {
                  setCheckAgeRole(e.target.checked);
                  setCancelWarning(null);
                }}
                className="mt-0.5 w-5 h-5 rounded border-2 border-gray-400 text-[#001B3A] focus:ring-2 focus:ring-[#001B3A] cursor-pointer shrink-0"
              />
              <span className="text-xs sm:text-sm text-black font-semibold leading-snug group-hover:text-gray-900">
                Saya berumur 18 tahun dan ke atas serta warganegara Malaysia serta seorang Pegawai PDRM, Polis Bantuan dan Pembantu Keselamatan.
              </span>
            </label>

            {/* Checkbox 2 */}
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={checkNoCrime}
                onChange={(e) => {
                  setCheckNoCrime(e.target.checked);
                  setCancelWarning(null);
                }}
                className="mt-0.5 w-5 h-5 rounded border-2 border-gray-400 text-[#001B3A] focus:ring-2 focus:ring-[#001B3A] cursor-pointer shrink-0"
              />
              <span className="text-xs sm:text-sm text-black font-semibold leading-snug group-hover:text-gray-900">
                Saya mengesahkan bahawa laporan polis bantuan yang saya buat ini tidak melibat sebarang unsur jenayah, penipuan, manipulasi dan sabotaj.
              </span>
            </label>
          </div>

          {/* Action Buttons: Batal & Sambung */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleCancel}
              className="flex-1 py-2.5 px-4 rounded-xl border-2 border-gray-300 bg-white hover:bg-gray-100 text-gray-700 font-bold text-sm transition-colors cursor-pointer"
            >
              Batal
            </button>

            <button
              type="button"
              onClick={handleContinue}
              disabled={!isConfirmed}
              className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 transition-all shadow-sm ${
                isConfirmed
                  ? 'bg-[#001B3A] text-white hover:bg-[#002652] active:scale-[0.98] border border-[#FFD700] cursor-pointer'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed opacity-70'
              }`}
            >
              <Check className="w-4 h-4 text-[#FFD700]" />
              <span>Sambung</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
