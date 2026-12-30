import React, { useState } from 'react';
import { ArrowLeft, BookOpen, BookMarked, FolderArchive, Search, X } from 'lucide-react';
import { AppSettings } from '../types';
import { ShieldLogo } from './ShieldLogo';
import { PTKPN_H602_CONTENT } from '../data/ptkpnH602';
import { UNDANG_AM_MALAYSIA_CONTENT } from '../data/undangAmMalaysia';
import { KTJ_AKTA_593_CONTENT } from '../data/ktjAkta593';
import { KANUN_KESEKSAAN_AKTA_574_CONTENT } from '../data/kanunKeseksaanAkta574';
import { AKTA_PERHIMPUNAN_AMAN_736_CONTENT } from '../data/aktaPerhimpunanAman736';
import { AKTA_POLIS_1967_CONTENT } from '../data/aktaPolis1967';
import { AKTA_POLIS_344_CONTENT } from '../data/aktaPolis344';
import { PTKPN_WAJIB_TAHU_CONTENT } from '../data/ptkpnWajibTahu';
import { SENJATA_BERJADUAL_TBATON_CONTENT } from '../data/senjataBerjadualTBaton';
import { PANDUAN_PENUGASAN_MAPA_CONTENT } from '../data/panduanPenugasanMapa';
import { GARIS_PANDUAN_PAKAIAN_SERAGAM_CONTENT } from '../data/garisPanduanPakaianSeragam';
import { BUKU_LAGU_CONTENT } from '../data/bukuLagu';
import { AKTA_APJ_DAN_PENDAFTARAN_NEGARA_CONTENT } from '../data/aktaApjDanPendaftaranNegara';
import { KAWAD_KAKI_PDRM_CONTENT } from '../data/kawadKakiPdrm';

interface PerpustakaanModuleProps {
  onBackToHome: () => void;
  onOpenSavedArchive: () => void;
  settings: AppSettings;
}

interface BookItem {
  id: number;
  title: string;
  subtitle?: string;
  accentColor: string;
  spineColor: string;
  content?: string;
}

const BOOKS_LIST: BookItem[] = [
  {
    id: 1,
    title: 'PTKPN H602',
    subtitle: 'Perintah Tetap KPN H 602 (Polis Bantuan)',
    accentColor: 'from-[#001B3A] to-[#002f66]',
    spineColor: 'bg-[#FFD700]',
    content: PTKPN_H602_CONTENT,
  },
  {
    id: 2,
    title: 'Undang² Am Malaysia',
    subtitle: 'Himpunan Undang-Undang Am Malaysia (Jilid I & II)',
    accentColor: 'from-[#7A1C1C] to-[#992424]',
    spineColor: 'bg-[#FFD700]',
    content: UNDANG_AM_MALAYSIA_CONTENT,
  },
  {
    id: 3,
    title: 'KTJ / APJ Akta 593',
    subtitle: 'Kanun Tatacara Jenayah Akta 593 & Kaedah-Kaedah',
    accentColor: 'from-[#0F4C3A] to-[#166950]',
    spineColor: 'bg-[#FFD700]',
    content: KTJ_AKTA_593_CONTENT,
  },
  {
    id: 4,
    title: 'Kanun Keseksaan Akta 574',
    subtitle: 'Kanun Keseksaan (Akta 574) – Kesalahan Jenayah & Hukuman',
    accentColor: 'from-[#1E293B] to-[#334155]',
    spineColor: 'bg-[#FFD700]',
    content: KANUN_KESEKSAAN_AKTA_574_CONTENT,
  },
  {
    id: 5,
    title: 'Akta Perhimpunan Aman 2012 (Akta 736)',
    subtitle: 'Akta Perhimpunan Aman 2012 (APA 2012) – Akta 736',
    accentColor: 'from-[#3B1D5A] to-[#52287D]',
    spineColor: 'bg-[#FFD700]',
    content: AKTA_PERHIMPUNAN_AMAN_736_CONTENT,
  },
  {
    id: 6,
    title: 'AKTA POLIS NO. 41 - 1967',
    subtitle: 'Akta Polis 1967 & Peraturan-Peraturan Polis (Kelakuan dan Tatatertib) 1970',
    accentColor: 'from-[#00334E] to-[#004E75]',
    spineColor: 'bg-[#FFD700]',
    content: AKTA_POLIS_1967_CONTENT,
  },
  {
    id: 7,
    title: 'AKTA POLIS 1967 (AKTA 344)',
    subtitle: 'Akta Polis 1967 (Akta 344) – Kursus Asas Polis Bantuan',
    accentColor: 'from-[#5C3A10] to-[#7D4F16]',
    spineColor: 'bg-[#FFD700]',
    content: AKTA_POLIS_344_CONTENT,
  },
  {
    id: 8,
    title: 'Senarai PTKPN Wajib Tahu',
    subtitle: 'Senarai Bahagian Perintah Tetap Ketua Polis Negara (PTKPN) – Kursus Asas PB',
    accentColor: 'from-[#1F3A3D] to-[#2C5257]',
    spineColor: 'bg-[#FFD700]',
    content: PTKPN_WAJIB_TAHU_CONTENT,
  },
  {
    id: 9,
    title: 'Senjata Berjadual T-Baton',
    subtitle: 'Pakej Latihan Pengendalian T-Baton & Arahan Pentadbiran Bil. 12/2009',
    accentColor: 'from-[#4A1525] to-[#6B1E36]',
    spineColor: 'bg-[#FFD700]',
    content: SENJATA_BERJADUAL_TBATON_CONTENT,
  },
  {
    id: 10,
    title: 'Panduan Penugasan Polis Bantuan oleh MAPA',
    subtitle: 'Garis Panduan Operasi, Etika, Kuasa & Prosedur Polis Bantuan (MAPA)',
    accentColor: 'from-[#0B2545] to-[#134074]',
    spineColor: 'bg-[#FFD700]',
    content: PANDUAN_PENUGASAN_MAPA_CONTENT,
  },
  {
    id: 11,
    title: 'GARIS PANDUAN PAKAIAN SERAGAM',
    subtitle: 'Arahan Pentadbiran Bil. 1/2016 Buku Garis Panduan Pakaian Seragam Utama PDRM & PB',
    accentColor: 'from-[#1B4332] to-[#2D6A4F]',
    spineColor: 'bg-[#FFD700]',
    content: GARIS_PANDUAN_PAKAIAN_SERAGAM_CONTENT,
  },
  {
    id: 12,
    title: 'Akta Pengangkutan Jalan dan Akta Pendaftaran Negara',
    subtitle: 'Akta Pengangkutan Jalan 1987 [Akta 333] & Akta Pendaftaran Negara 1959 [Akta 78]',
    accentColor: 'from-[#3D2C8D] to-[#5438DC]',
    spineColor: 'bg-[#FFD700]',
    content: AKTA_APJ_DAN_PENDAFTARAN_NEGARA_CONTENT,
  },
  {
    id: 13,
    title: 'Kawad Kaki PDRM',
    subtitle: 'Buku Panduan Kawad PDRM – Sejarah, Takrif, Kata Perintah & Tatacara Perlakuan',
    accentColor: 'from-[#6A2E35] to-[#8C3D46]',
    spineColor: 'bg-[#FFD700]',
    content: KAWAD_KAKI_PDRM_CONTENT,
  },
  {
    id: 14,
    title: 'Buku Lagu',
    subtitle: 'Koleksi Lagu Rasmi Pasukan PDRM & Polis Bantuan',
    accentColor: 'from-[#0F3460] to-[#1A508B]',
    spineColor: 'bg-[#FFD700]',
    content: BUKU_LAGU_CONTENT,
  },
];

export const PerpustakaanModule: React.FC<PerpustakaanModuleProps> = ({
  onBackToHome,
  onOpenSavedArchive,
  settings,
}) => {
  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [globalSearchInput, setGlobalSearchInput] = useState('');
  const [submittedGlobalQuery, setSubmittedGlobalQuery] = useState('');
  const agencyShort = settings.agencyName || 'UTeM';

  const getFilteredContent = (rawContent: string) => {
    if (!searchQuery.trim()) return rawContent;
    const blocks = rawContent.split(/\n\s*\n/);
    const matched = blocks.filter((b) =>
      b.toLowerCase().includes(searchQuery.trim().toLowerCase())
    );
    return matched.length > 0
      ? matched.join('\n\n')
      : `Tiada perenggan ditemui untuk carian "${searchQuery}".`;
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedGlobalQuery(globalSearchInput.trim());
  };

  const globalSearchResults = React.useMemo(() => {
    const q = submittedGlobalQuery.trim().toLowerCase();
    if (!q) return [];

    return BOOKS_LIST.map((book) => {
      const titleMatch =
        book.title.toLowerCase().includes(q) ||
        (book.subtitle && book.subtitle.toLowerCase().includes(q));
      const matchedBlocks = book.content
        ? book.content
            .split(/\n\s*\n/)
            .filter((block) => block.toLowerCase().includes(q))
        : [];

      if (!titleMatch && matchedBlocks.length === 0) return null;

      return {
        book,
        matchedBlocks:
          matchedBlocks.length > 0
            ? matchedBlocks
            : book.content
            ? [book.content.split(/\n\s*\n/).slice(0, 3).join('\n\n')]
            : [],
      };
    }).filter(Boolean) as { book: BookItem; matchedBlocks: string[] }[];
  }, [submittedGlobalQuery]);

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans select-none">
      {/* Top App Bar */}
      <header className="no-print bg-[#001B3A] text-white border-b-2 border-[#FFD700] px-4 py-3 sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={
                selectedBook
                  ? () => {
                      setSelectedBook(null);
                      setSearchQuery('');
                    }
                  : onBackToHome
              }
              type="button"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-1.5 text-xs sm:text-sm font-bold cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-[#FFD700]" />
              <span>{selectedBook ? 'Kembali ke Rak Buku' : 'Menu Utama'}</span>
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-wide flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#FFD700]" />
                <span>{selectedBook ? selectedBook.title : 'Perpustakaan'}</span>
              </h1>
              <p className="text-[11px] text-gray-300">
                {selectedBook?.subtitle ||
                  `Koleksi Rujukan & Buku Panduan Polis Bantuan ${agencyShort}`}
              </p>
            </div>
          </div>

          <button
            onClick={onOpenSavedArchive}
            type="button"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFD700] text-[#001B3A] font-black text-xs hover:bg-[#e6c200] transition-colors shadow-xs cursor-pointer"
          >
            <FolderArchive className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Baca Yang Disimpan</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl mx-auto w-full p-4 sm:p-6 text-black">
        {selectedBook ? (
          /* Selected Book Reader Layer */
          <div className="bg-white rounded-2xl border-2 border-[#001B3A] shadow-md p-4 sm:p-7 space-y-4 animate-fadeIn text-black">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-300 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-14 rounded-md bg-[#001B3A] border-l-4 border-[#FFD700] flex items-center justify-center text-[#FFD700] font-black shadow-xs shrink-0">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-black">
                    Dokumen Rujukan Rasmi Polis Bantuan {agencyShort}
                  </span>
                  <h2 className="text-lg sm:text-xl font-black text-black">
                    {selectedBook.title}
                  </h2>
                  {selectedBook.subtitle && (
                    <p className="text-xs text-black font-semibold">{selectedBook.subtitle}</p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedBook(null);
                  setSearchQuery('');
                }}
                className="px-3.5 py-2 rounded-lg bg-[#001B3A] hover:bg-[#002855] text-white text-xs font-bold cursor-pointer border border-[#FFD700]"
              >
                Tutup Buku
              </button>
            </div>

            {selectedBook.content ? (
              <div className="space-y-4">
                {/* Search inside book */}
                <div className="relative">
                  <Search className="w-4 h-4 text-black absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Cari kata kunci atau nombor perenggan di dalam ${selectedBook.title}...`}
                    className="w-full pl-10 pr-9 py-2.5 text-sm font-medium text-black placeholder:text-black/70 border border-gray-400 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-[#001B3A] bg-white"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-black hover:text-black cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Book Text Content Container */}
                <div className="bg-white rounded-xl border border-gray-300 p-4 sm:p-6 max-h-[70vh] overflow-y-auto select-text shadow-inner">
                  <div
                    className="whitespace-pre-wrap text-[16px] sm:text-[17px] leading-relaxed text-black font-sans"
                    style={{ fontFamily: 'Arial, sans-serif', color: '#000000' }}
                  >
                    {getFilteredContent(selectedBook.content)}
                  </div>
                </div>
              </div>
            ) : (
              <div className="min-h-[380px] bg-white rounded-xl border border-gray-300 p-6 flex flex-col items-center justify-center text-center space-y-3 text-black">
                <BookMarked className="w-12 h-12 text-[#001B3A]" />
                <h3 className="text-base font-black text-black">
                  Halaman Kandungan {selectedBook.title}
                </h3>
                <p className="text-xs sm:text-sm text-black max-w-md leading-relaxed">
                  Ruangan kandungan untuk <strong>{selectedBook.title}</strong> sedia untuk diisi dengan nota rujukan, perintah tetap, atau prosedur operasi standard (SOP) Polis Bantuan {agencyShort}.
                </p>
              </div>
            )}
          </div>
        ) : (
          /* Global Search Engine Bar + Book-Shaped Buttons Grid */
          <div className="space-y-5 animate-fadeIn text-black">
            {/* Satu Panel Bar Enjin Carian (Butang Carian & Butang Enter Sahaja) */}
            <form
              onSubmit={handleGlobalSearchSubmit}
              className="bg-white p-3 sm:p-3.5 rounded-xl border-2 border-[#001B3A] shadow-xs flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-black absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={globalSearchInput}
                  onChange={(e) => {
                    setGlobalSearchInput(e.target.value);
                    if (!e.target.value.trim()) {
                      setSubmittedGlobalQuery('');
                    }
                  }}
                  placeholder="Cari kata kunci semua buku rujukan di sini (cth: tangkapan, seksyen 23, gari, pakaian seragam)..."
                  className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm font-semibold text-black placeholder:text-black/70 bg-white border border-gray-400 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#001B3A]"
                />
                {globalSearchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalSearchInput('');
                      setSubmittedGlobalQuery('');
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-black hover:text-black cursor-pointer"
                    title="Padam carian"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="px-4 sm:px-5 py-2.5 rounded-lg bg-[#001B3A] hover:bg-[#002b5c] text-[#FFD700] font-black text-xs sm:text-sm tracking-wide border border-[#FFD700] transition-colors cursor-pointer shrink-0 shadow-xs"
              >
                Enter
              </button>
            </form>

            {/* Paparan Keputusan Rujukan Pantas Merentas Semua Buku */}
            {submittedGlobalQuery && (
              <div className="bg-white rounded-xl border-2 border-[#001B3A] shadow-md p-4 sm:p-5 space-y-4 animate-fadeIn select-text text-black">
                <div className="flex items-center justify-between border-b border-gray-300 pb-3">
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-black">
                      Hasil Carian Pantas: &ldquo;{submittedGlobalQuery}&rdquo;
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-black">
                      Ditemui dalam {globalSearchResults.length} buah buku rujukan
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalSearchInput('');
                      setSubmittedGlobalQuery('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-gray-200 hover:bg-gray-300 text-black text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    Tutup Carian
                  </button>
                </div>

                {globalSearchResults.length > 0 ? (
                  <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                    {globalSearchResults.map(({ book, matchedBlocks }) => (
                      <div
                        key={book.id}
                        className="rounded-xl border border-gray-400 bg-white p-3.5 sm:p-4 space-y-2.5 text-black"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-300 pb-2">
                          <div>
                            <span className="inline-block text-[11px] font-black uppercase tracking-wider bg-[#001B3A] text-[#FFD700] px-2 py-0.5 rounded mr-2">
                              Buku {book.id}
                            </span>
                            <span className="text-base sm:text-lg font-black text-black">
                              {book.title}
                            </span>
                            {book.subtitle && (
                              <p className="text-xs sm:text-sm text-black font-semibold mt-0.5">
                                {book.subtitle}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBook(book);
                              setSearchQuery(submittedGlobalQuery);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#001B3A] hover:bg-[#002b5c] text-[#FFD700] text-xs sm:text-sm font-bold cursor-pointer border border-[#FFD700] shrink-0"
                          >
                            Buka Buku ({matchedBlocks.length} petikan)
                          </button>
                        </div>
                        <div
                          className="whitespace-pre-wrap text-[15.5px] sm:text-[16.5px] leading-relaxed text-black max-h-60 overflow-y-auto bg-white p-3.5 rounded-lg border border-gray-300"
                          style={{ fontFamily: 'Arial, sans-serif', color: '#000000' }}
                        >
                          {matchedBlocks.join('\n\n----------------------------------------\n\n')}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-base font-semibold text-black">
                    Tiada maklumat ditemui untuk kata kunci{' '}
                    <strong className="text-black">&ldquo;{submittedGlobalQuery}&rdquo;</strong>{' '}
                    di dalam mana-mana buku perpustakaan.
                  </div>
                )}
              </div>
            )}

            {/* Grid Button Berbentuk Buku */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 sm:gap-5 pt-1">
              {BOOKS_LIST.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => setSelectedBook(book)}
                  className="group flex flex-col items-center focus:outline-hidden cursor-pointer"
                >
                  {/* 3D Book-Shaped Button Icon */}
                  <div className="relative w-28 sm:w-32 h-38 sm:h-42 transition-all duration-200 group-hover:-translate-y-1.5 group-active:scale-95">
                    {/* Book Page Edges (Right & Bottom 3D effect) */}
                    <div className="absolute inset-y-1 right-0 w-3 bg-gray-200 rounded-r-md border-r border-y border-gray-400 translate-x-1 shadow-md" />
                    <div className="absolute inset-x-2 bottom-0 h-2.5 bg-gray-100 rounded-b-md border-b border-x border-gray-400 translate-y-1" />

                    {/* Main Book Cover */}
                    <div
                      className={`relative w-full h-full rounded-r-xl rounded-l-sm bg-gradient-to-br ${book.accentColor} border-2 border-[#001B3A] shadow-lg flex flex-col justify-between p-3 overflow-hidden`}
                    >
                      {/* Book Spine (Left Binding) */}
                      <div className="absolute inset-y-0 left-0 w-3.5 bg-black/35 border-r border-white/20 flex flex-col justify-between py-2">
                        <span className={`w-full h-1 ${book.spineColor} opacity-80`} />
                        <span className={`w-full h-1 ${book.spineColor} opacity-80`} />
                      </div>

                      {/* Top Gold Trim Line */}
                      <div className="pl-2 flex items-center justify-between">
                        <span className="text-[9px] font-black tracking-widest text-[#FFD700]/90 uppercase">
                          PB {agencyShort}
                        </span>
                        <span className="w-4 h-4 rounded-full bg-[#FFD700]/20 border border-[#FFD700]/60 flex items-center justify-center text-[9px] font-black text-[#FFD700]">
                          {book.id}
                        </span>
                      </div>

                      {/* Center Book Emblem & Icon */}
                      <div className="pl-2 my-auto flex flex-col items-center justify-center">
                        <div className="w-11 h-11 rounded-full bg-white/10 border border-[#FFD700]/70 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform shadow-inner">
                          <BookOpen className="w-5 h-5 text-[#FFD700]" />
                        </div>
                        <div className="w-12 h-0.5 bg-[#FFD700]/60 rounded-full" />
                      </div>

                      {/* Bottom Cover Stamp */}
                      <div className="pl-2 text-center">
                        <span className="block text-[9.5px] font-black tracking-wider text-white/95 uppercase bg-black/30 rounded py-0.5 px-1 border border-white/15 truncate">
                          {book.title}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Tajuk Di Bawah Ikon Buku */}
                  <span className="mt-3 text-sm font-black text-[#001B3A] group-hover:text-blue-800 tracking-wide text-center">
                    {book.title}
                  </span>
                </button>
              ))}
            </div>

            {/* Footer note */}
            <div className="pt-4 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-gray-200 text-xs text-gray-500 shadow-2xs">
                <ShieldLogo size="sm" customLogoUrl={settings.customLogoUrl} />
                <span>Perpustakaan Digital Polis Bantuan {agencyShort}</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
