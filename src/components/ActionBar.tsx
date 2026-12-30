import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Send,
  Save,
  Printer,
  MessageCircle,
  Mail,
  Copy,
  Check,
  ChevronDown,
} from 'lucide-react';

interface ActionBarProps {
  onBackToEdit: () => void;
  onSave: () => void;
  isSaved?: boolean;
  saveCountText?: string;
  orientation?: 'portrait' | 'landscape';
  paperSize?: 'A4' | 'A6';
  shareTitle: string;
  shareText: string;
  emailSubject: string;
  emailBody: string;
}

export const ActionBar: React.FC<ActionBarProps> = ({
  onBackToEdit,
  onSave,
  isSaved = false,
  saveCountText = '',
  orientation = 'portrait',
  paperSize = 'A4',
  shareTitle,
  shareText,
  emailSubject,
  emailBody,
}) => {
  const [isSendMenuOpen, setIsSendMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicked outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsSendMenuOpen(false);
      }
    };
    if (isSendMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSendMenuOpen]);

  const handlePrint = () => {
    setIsSendMenuOpen(false);
    document.body.classList.remove('print-landscape', 'print-portrait', 'print-a6', 'print-a4');
    document.body.classList.add(
      orientation === 'landscape' ? 'print-landscape' : 'print-portrait',
      paperSize === 'A6' ? 'print-a6' : 'print-a4'
    );

    // Dynamic @page rule injection to guarantee exact ISO page dimensions
    let pageCss = '@page { size: auto; margin: 8mm; }';
    if (paperSize === 'A6') {
      // ISO A6 Landscape: 148mm x 105mm, with 4mm margin
      pageCss = '@page { size: 148mm 105mm; margin: 4mm; }';
    } else if (orientation === 'landscape') {
      // ISO A4 Landscape: 297mm x 210mm, with 8mm margin
      pageCss = '@page { size: 297mm 210mm; margin: 8mm; }';
    } else {
      // ISO A4 Portrait: 210mm x 297mm, with 8mm margin
      pageCss = '@page { size: 210mm 297mm; margin: 8mm 10mm; }';
    }

    let styleEl = document.getElementById('dynamic-print-page-style');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'dynamic-print-page-style';
      document.head.appendChild(styleEl);
    }
    styleEl.innerHTML = pageCss;

    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handleWhatsApp = async () => {
    setIsSendMenuOpen(false);
    if (navigator.share && /mobile|android|iphone/i.test(navigator.userAgent)) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
        });
        return;
      } catch {
        // user cancelled or fallback
      }
    }
    const encodedText = encodeURIComponent(shareText);
    window.open(`https://api.whatsapp.com/send?text=${encodedText}`, '_blank');
  };

  const handleEmail = () => {
    setIsSendMenuOpen(false);
    const encodedSubject = encodeURIComponent(emailSubject);
    const encodedBody = encodeURIComponent(emailBody);
    window.location.href = `mailto:?subject=${encodedSubject}&body=${encodedBody}`;
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setIsSendMenuOpen(false);
      }, 1500);
    } catch {
      // fallback
    }
  };

  return (
    <div className="no-print relative bg-[#001B3A] text-white p-3 rounded-xl shadow-md border-2 border-[#FFD700] mb-4 z-30">
      {/* Exact 3 Buttons Required by the User */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {/* Butang 1: Kembali Edit */}
        <button
          onClick={onBackToEdit}
          type="button"
          className="flex items-center justify-center gap-1.5 py-3 px-2 sm:px-4 rounded-lg bg-white/10 hover:bg-white/20 active:bg-white/30 text-white font-bold text-sm transition-all border border-white/20 cursor-pointer text-center leading-tight"
        >
          <ArrowLeft className="w-4 h-4 text-[#FFD700] shrink-0" />
          <span>Kembali Edit</span>
        </button>

        {/* Butang 2: Hantar (Dropdown Popover Ke Bawah) */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsSendMenuOpen((prev) => !prev)}
            type="button"
            className="w-full h-full flex items-center justify-center gap-1.5 py-3 px-2 sm:px-4 rounded-lg bg-[#25D366] hover:bg-[#20ba59] active:bg-[#1caa51] text-white font-black text-sm shadow-sm transition-all cursor-pointer"
          >
            <Send className="w-4 h-4 shrink-0" />
            <span>Hantar</span>
            <ChevronDown
              className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isSendMenuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {/* Submenu Popover for 'Hantar' - Buka Ke Bawah */}
          {isSendMenuOpen && (
            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-72 sm:w-80 bg-white text-black rounded-xl shadow-2xl border-2 border-[#001B3A] p-2.5 z-50 space-y-1.5 animate-fadeIn">
              <div className="text-xs font-bold text-gray-600 px-2 py-1.5 border-b border-gray-100 flex items-center justify-between gap-2">
                <span>Pilih Kaedah Hantar / Kongsi:</span>
                <span className="text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold shrink-0">Pantas</span>
              </div>

              {/* 1. Simpan / Cetak PDF */}
              <button
                type="button"
                onClick={handlePrint}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-blue-50 text-left font-bold text-xs text-[#001B3A] transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-[#001B3A]">
                  <Printer className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="block leading-tight">Simpan / Cetak PDF</span>
                  <span className="text-[10px] text-gray-500 font-normal">Format kertas rasmi tanpa UI</span>
                </div>
              </button>

              {/* 2. Kongsi WhatsApp */}
              <button
                type="button"
                onClick={handleWhatsApp}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-emerald-50 text-left font-bold text-xs text-emerald-900 transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center text-[#25D366]">
                  <MessageCircle className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="block leading-tight">Kongsi WhatsApp</span>
                  <span className="text-[10px] text-gray-500 font-normal">Hantar teks laporan berstruktur</span>
                </div>
              </button>

              {/* 3. Hantar Emel */}
              <button
                type="button"
                onClick={handleEmail}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-sky-50 text-left font-bold text-xs text-sky-900 transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-sky-100 flex items-center justify-center text-sky-700">
                  <Mail className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="block leading-tight">Hantar Emel</span>
                  <span className="text-[10px] text-gray-500 font-normal">Membuka e-mel rasmi universiti</span>
                </div>
              </button>

              {/* 4. Salin Teks */}
              <button
                type="button"
                onClick={handleCopyText}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-gray-100 text-left font-semibold text-xs text-gray-800 transition-colors cursor-pointer border-t border-gray-100"
              >
                <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-700">
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </div>
                <span>{copied ? 'Teks Berjaya Disalin!' : 'Salin Teks Lengkap'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Butang 3: Simpan (Menyimpan rekod ke perpustakaan/arkib) */}
        <button
          onClick={onSave}
          type="button"
          className={`flex items-center justify-center gap-1.5 py-3 px-2 sm:px-4 rounded-lg font-black text-xs sm:text-sm shadow-sm transition-all cursor-pointer ${
            isSaved
              ? 'bg-amber-400 text-[#001B3A] border-2 border-[#001B3A]'
              : 'bg-[#FFD700] hover:bg-[#e6c200] active:bg-[#cca800] text-[#001B3A]'
          }`}
        >
          {isSaved ? <Check className="w-4 h-4 text-[#001B3A]" /> : <Save className="w-4 h-4 text-[#001B3A]" />}
          <div className="text-center leading-tight">
            <span>{isSaved ? 'Tersimpan' : 'Simpan'}</span>
            {saveCountText && (
              <span className="block text-[9px] font-bold opacity-80">{saveCountText}</span>
            )}
          </div>
        </button>
      </div>

      {orientation === 'landscape' && (
        <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-end text-[11px] text-gray-300">
          <span className="bg-white/10 px-2 py-0.5 rounded text-[10px]">
            Cetak: Pilih &apos;Landscape&apos;
          </span>
        </div>
      )}
    </div>
  );
};
